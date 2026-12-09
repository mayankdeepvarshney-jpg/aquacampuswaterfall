const express = require('express');
const store = require('../data/store');
const { createError, sanitizeText } = require('../middleware/security');

const router = express.Router();

const ALLOWED_SEVERITIES = ['low', 'medium', 'high'];
const ALLOWED_CATEGORIES = ['tap', 'pipe', 'flush', 'tank overflow'];

/**
 * Deterministic keyword fallback for leak triage when OPENAI_API_KEY is unset or fails.
 */
function fallbackLeakAnalysis(description, location) {
  const text = `${location} ${description}`.toLowerCase();

  let category = 'tap';
  if (/overflow|terrace|overhead|tank|parapet|roof/.test(text)) {
    category = 'tank overflow';
  } else if (/flush|cistern|toilet|bowl|flapper|float/.test(text)) {
    category = 'flush';
  } else if (/pipe|drain|burst|crack|cooler|joint|line|pooling/.test(text)) {
    category = 'pipe';
  }

  let severity = 'medium';
  if (/burst|flood|overflow|pouring|heavy|gushing|continuous|broken/.test(text)) {
    severity = 'high';
  } else if (/slow|occasional|minor|slight|tiny|small drip/.test(text)) {
    severity = 'low';
  }

  const actionsByCategory = {
    'tank overflow':
      'Switch off the overhead pump/float supply immediately and alert the hostel warden and campus plumber.',
    pipe:
      'Close the nearest isolation valve, place a warning cone if water pools, and dispatch plumbing maintenance.',
    flush:
      'Shut the angle valve behind the cistern to stop silent water loss and schedule a flapper/float valve check.',
    tap:
      'Close the sub-valve if stuck open, place a bucket to collect drips, and assign a washer/cartridge replacement.'
  };

  return {
    severity,
    category,
    action: actionsByCategory[category]
  };
}

/**
 * Validate and normalize leak suggestion payload from LLM or fallback.
 */
function validateLeakSuggestion(raw, fallback) {
  const severity = ALLOWED_SEVERITIES.includes(String(raw?.severity || '').toLowerCase())
    ? String(raw.severity).toLowerCase()
    : fallback.severity;

  const category = ALLOWED_CATEGORIES.includes(String(raw?.category || '').toLowerCase())
    ? String(raw.category).toLowerCase()
    : fallback.category;

  const actionClean = sanitizeText(raw?.action || '', 240);
  const action = actionClean.length >= 10 ? actionClean : fallback.action;

  return { severity, category, action };
}

/**
 * Deterministic fallback for personalized pledge tips based on wrong quiz answers.
 */
function fallbackPledgeRecommendations(userId) {
  const userAnswers = store.quiz_answers.filter((a) => a.user_id === userId);
  const wrongQuestions = userAnswers
    .map((a) => {
      const q = store.quiz_questions.find((qq) => qq.id === a.question_id);
      return q && a.choice !== q.correct_index ? q : null;
    })
    .filter(Boolean);

  const pledgedIds = new Set(
    store.pledges.filter((p) => p.user_id === userId).map((p) => p.tip_id)
  );

  // Map quiz question topics to relevant tip IDs
  const questionToTips = {
    1: [1, 16],
    2: [2, 14],
    3: [5, 12],
    4: [3, 20],
    5: [11, 12],
    6: [13, 1],
    7: [4, 18],
    8: [6, 7],
    9: [9, 10],
    10: [17, 3]
  };

  const picks = [];
  const seenTipIds = new Set();

  for (const q of wrongQuestions) {
    const candidates = questionToTips[q.id] || [];
    for (const tipId of candidates) {
      if (picks.length >= 3) break;
      if (seenTipIds.has(tipId) || pledgedIds.has(tipId)) continue;
      const tip = store.tips.find((t) => t.id === tipId);
      if (tip) {
        seenTipIds.add(tipId);
        picks.push({
          tip_id: tip.id,
          title: tip.title,
          action: tip.action,
          source: tip.source,
          reason: `Recommended because Question #${q.id} focused on this habit.`
        });
      }
    }
  }

  // Fill remaining slots up to 3 with unpledged tips
  for (const tip of store.tips) {
    if (picks.length >= 3) break;
    if (seenTipIds.has(tip.id) || pledgedIds.has(tip.id)) continue;
    seenTipIds.add(tip.id);
    picks.push({
      tip_id: tip.id,
      title: tip.title,
      action: tip.action,
      source: tip.source,
      reason: wrongQuestions.length
        ? 'High-impact hostel conservation habit to complement your quiz review.'
        : 'Great starter water-saving habit for hostel residents.'
    });
  }

  return {
    based_on_wrong_count: wrongQuestions.length,
    recommendations: picks.slice(0, 3)
  };
}

async function callOpenAIJson(systemPrompt, userPrompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      }),
      signal: controller.signal
    });

    if (!response.ok) return null;
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content);
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// POST /api/ai/suggest
router.post('/suggest', async (req, res, next) => {
  try {
    const mode = req.body?.mode === 'pledge_recommendations' ? 'pledge_recommendations' : 'leak';

    if (mode === 'pledge_recommendations') {
      const userId = Number(req.body?.user_id);
      const user = store.users.find((u) => u.id === userId);
      if (!user) {
        throw createError(404, 'User not found for personalized recommendations.');
      }

      const fallback = fallbackPledgeRecommendations(userId);
      let finalResult = fallback;
      let provider = 'rule-fallback';

      if (process.env.OPENAI_API_KEY) {
        const userAnswers = store.quiz_answers.filter((a) => a.user_id === userId);
        const wrongTopics = userAnswers
          .map((a) => {
            const q = store.quiz_questions.find((qq) => qq.id === a.question_id);
            return q && a.choice !== q.correct_index ? q.question : null;
          })
          .filter(Boolean);

        const catalog = store.tips.map((t) => ({ id: t.id, title: t.title }));
        const aiJson = await callOpenAIJson(
          'You recommend 3 water conservation tips from the provided catalog JSON. Return JSON: {"recommendations":[{"tip_id":number,"reason":string}]}. Only choose tip_id values from the catalog.',
          JSON.stringify({ wrong_questions: wrongTopics, catalog })
        );

        if (Array.isArray(aiJson?.recommendations)) {
          const validated = [];
          const seen = new Set();
          for (const rec of aiJson.recommendations) {
            const tip = store.tips.find((t) => t.id === Number(rec?.tip_id));
            if (tip && !seen.has(tip.id)) {
              seen.add(tip.id);
              validated.push({
                tip_id: tip.id,
                title: tip.title,
                action: tip.action,
                source: tip.source,
                reason:
                  sanitizeText(rec?.reason || '', 160) ||
                  'Personalized recommendation based on your quiz.'
              });
            }
            if (validated.length >= 3) break;
          }
          if (validated.length === 3) {
            finalResult = {
              based_on_wrong_count: fallback.based_on_wrong_count,
              recommendations: validated
            };
            provider = 'openai';
          }
        }
      }

      return res.json({
        mode: 'pledge_recommendations',
        ai_label: 'AI suggestion hai',
        provider,
        ...finalResult
      });
    }

    // Default: Leak triage suggestion
    const description = sanitizeText(req.body?.description, 600);
    const location = sanitizeText(req.body?.location || '', 120);

    if (description.length < 5) {
      throw createError(400, 'Write at least 5 characters in description for AI suggestion.');
    }

    const fallback = fallbackLeakAnalysis(description, location);
    let suggestion = fallback;
    let provider = 'rule-fallback';

    if (process.env.OPENAI_API_KEY) {
      const aiJson = await callOpenAIJson(
        'Classify campus water leaks. Return JSON strictly: {"severity":"low"|"medium"|"high","category":"tap"|"pipe"|"flush"|"tank overflow","action":"short practical immediate action under 180 chars"}.',
        `Location: ${location || 'Campus'}\nDescription: ${description}`
      );
      if (aiJson) {
        suggestion = validateLeakSuggestion(aiJson, fallback);
        provider = 'openai';
      }
    }

    return res.json({
      mode: 'leak',
      ai_label: 'AI suggestion hai',
      provider,
      ...suggestion
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
