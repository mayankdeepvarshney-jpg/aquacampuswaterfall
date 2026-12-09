const express = require('express');
const store = require('../data/store');
const { createError } = require('../middleware/security');

const router = express.Router();

function gradeForUser(userId) {
  const userAnswers = store.quiz_answers.filter((a) => a.user_id === userId);
  const answerMap = new Map(userAnswers.map((a) => [a.question_id, a.choice]));
  const allAnswered =
    store.quiz_questions.length > 0 &&
    store.quiz_questions.every((q) => answerMap.has(q.id));

  if (!allAnswered) {
    return { submitted: false, saved_answers: userAnswers, results: null, score: 0, total: store.quiz_questions.length };
  }

  let score = 0;
  const results = store.quiz_questions.map((q) => {
    const choice = answerMap.get(q.id);
    const is_correct = choice === q.correct_index;
    if (is_correct) score += 1;
    return {
      question_id: q.id,
      choice,
      correct_index: q.correct_index,
      is_correct,
      explanation: q.explanation
    };
  });

  return {
    submitted: true,
    saved_answers: userAnswers,
    results,
    score,
    total: store.quiz_questions.length,
    percentage: Math.round((score / store.quiz_questions.length) * 100)
  };
}

// GET /api/quiz?user_id=
router.get('/', (req, res) => {
  const questions = store.quiz_questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options
  }));

  const userId = Number(req.query.user_id);
  if (userId && store.users.some((u) => u.id === userId)) {
    const graded = gradeForUser(userId);
    return res.json({ questions, ...graded });
  }

  res.json({
    questions,
    submitted: false,
    saved_answers: [],
    results: null,
    score: 0,
    total: questions.length
  });
});

// POST /api/quiz/submit { user_id, answers: [{ question_id, choice }] }
router.post('/submit', (req, res, next) => {
  try {
    const userId = Number(req.body?.user_id);
    const answers = req.body?.answers;

    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      throw createError(404, 'User not found. Please sign in again.');
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      throw createError(400, 'Answers array is required.');
    }

    const questionMap = new Map(store.quiz_questions.map((q) => [q.id, q]));
    const normalized = new Map();

    for (const item of answers) {
      const qId = Number(item?.question_id);
      const choice = Number(item?.choice);
      const q = questionMap.get(qId);
      if (!q) {
        throw createError(400, `Invalid question_id: ${item?.question_id}`);
      }
      if (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length) {
        throw createError(400, `Invalid choice for question ${qId}.`);
      }
      normalized.set(qId, choice);
    }

    if (normalized.size < store.quiz_questions.length) {
      const missing = store.quiz_questions
        .filter((q) => !normalized.has(q.id))
        .map((q) => q.id);
      throw createError(
        400,
        `Please answer all questions before submitting. Missing: Q${missing.join(', Q')}.`,
        { missing }
      );
    }

    store.quiz_answers = store.quiz_answers.filter((a) => a.user_id !== userId);
    for (const [question_id, choice] of normalized.entries()) {
      store.quiz_answers.push({ user_id: userId, question_id, choice });
    }

    const graded = gradeForUser(userId);
    res.status(200).json(graded);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/quiz/answers?user_id=
router.delete('/answers', (req, res, next) => {
  try {
    const userId = Number(req.query.user_id || req.body?.user_id);
    if (!userId || !store.users.some((u) => u.id === userId)) {
      throw createError(400, 'Valid user_id is required.');
    }
    store.quiz_answers = store.quiz_answers.filter((a) => a.user_id !== userId);
    res.json({ cleared: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
