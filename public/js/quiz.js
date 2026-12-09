(function () {
  const { escapeHtml, showToast, initSharedShell } = window.PortalUI;
  const API = window.PortalAPI;

  const authGate = document.getElementById('quiz-auth-gate');
  const workspace = document.getElementById('quiz-workspace');
  const loadingBox = document.getElementById('quiz-loading');
  const quizContent = document.getElementById('quiz-content');
  const container = document.getElementById('quiz-questions-container');
  const quizForm = document.getElementById('quiz-form');
  const progressLabel = document.getElementById('quiz-progress-label');
  const progressBar = document.getElementById('quiz-progress-bar');
  const userCaption = document.getElementById('quiz-user-caption');
  const scoreBadge = document.getElementById('quiz-score-badge');
  const heroTier = document.getElementById('hero-quiz-tier');
  const errorBanner = document.getElementById('quiz-error-banner');
  const resultBanner = document.getElementById('quiz-result-banner');
  const filterBar = document.getElementById('quiz-filter-bar');
  const emptyState = document.getElementById('quiz-empty-state');
  const emptyTitle = document.getElementById('quiz-empty-title');
  const emptyDesc = document.getElementById('quiz-empty-desc');
  const emptyBtn = document.getElementById('quiz-empty-btn');
  const clearQuizBtn = document.getElementById('clear-quiz-btn');
  const retakeQuizBtn = document.getElementById('retake-quiz-btn');
  const submitQuizBtn = document.getElementById('submit-quiz-btn');

  const LETTERS = ['A', 'B', 'C', 'D'];

  let questions = [];
  let selectedAnswers = {};
  let gradedResultsMap = new Map();
  let isSubmitted = false;
  let scoreInfo = { score: 0, total: 0, percentage: 0 };
  let reviewFilter = 'all';
  let invalidQuestionIds = new Set();

  initSharedShell();

  function getTierLabel(score, total) {
    if (!total) return 'Ready';
    const pct = (score / total) * 100;
    if (pct >= 80) return 'Aqua Champion';
    if (pct >= 50) return 'Water Guardian';
    return 'Eco Explorer';
  }

  function syncFilterButtons() {
    document.querySelectorAll('[data-quiz-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-quiz-filter') === reviewFilter);
    });
  }

  function updateProgress() {
    const user = API.getSessionUser();
    if (!user) return;

    const total = questions.length;
    const answeredCount = questions.filter((q) => selectedAnswers[q.id] !== undefined).length;
    const pct = total ? Math.round((answeredCount / total) * 100) : 0;

    progressLabel.textContent = `${answeredCount} of ${total} answered`;
    progressBar.style.width = `${pct}%`;
    userCaption.textContent = `Active profile: ${user.name} (${user.role})`;

    if (isSubmitted) {
      const tier = getTierLabel(scoreInfo.score, total);
      heroTier.textContent = tier;
      scoreBadge.textContent = `Score: ${scoreInfo.score} / ${total}`;
      scoreBadge.className = scoreInfo.score >= 7 ? 'badge badge-teal' : 'badge badge-warning';
      resultBanner.innerHTML = `
        <div>
          <strong>${escapeHtml(tier)}!</strong> You scored <strong>${scoreInfo.score} out of ${total}</strong>
          (${scoreInfo.percentage}%). Review explanations below or check personalized AI tips on My Pledges.
        </div>
      `;
      resultBanner.classList.remove('hidden');
      filterBar.classList.remove('hidden');
      retakeQuizBtn.classList.remove('hidden');
      submitQuizBtn.textContent = 'Update Answers';
    } else {
      heroTier.textContent = answeredCount > 0 ? `${answeredCount}/${total} Done` : 'Ready';
      scoreBadge.textContent = 'In Progress';
      scoreBadge.className = 'badge badge-blue';
      resultBanner.classList.add('hidden');
      filterBar.classList.add('hidden');
      retakeQuizBtn.classList.add('hidden');
      submitQuizBtn.textContent = 'Submit Quiz';
    }
  }

  function renderQuestions() {
    if (questions.length === 0) {
      container.innerHTML = '';
      emptyTitle.textContent = 'No quiz questions available';
      emptyDesc.textContent = 'The server returned 0 quiz questions.';
      emptyState.classList.remove('hidden');
      submitQuizBtn.disabled = true;
      return;
    }

    submitQuizBtn.disabled = false;

    const visibleQuestions =
      isSubmitted && reviewFilter === 'incorrect'
        ? questions.filter((q) => {
            const res = gradedResultsMap.get(q.id);
            return res && !res.is_correct;
          })
        : questions;

    if (visibleQuestions.length === 0) {
      container.innerHTML = '';
      emptyTitle.textContent = 'Perfect Score — Zero Mistakes!';
      emptyDesc.textContent = 'You answered every question correctly, so there are no incorrect questions to review.';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');

    container.innerHTML = visibleQuestions
      .map((q) => {
        const chosen = selectedAnswers[q.id];
        const hasError = invalidQuestionIds.has(q.id);
        const result = gradedResultsMap.get(q.id);
        const showGrade = isSubmitted && result;

        return `
          <article class="quiz-card ${hasError ? 'has-error' : ''}" id="quiz-q-${q.id}">
            <div class="card-header" style="margin-bottom: 0.5rem;">
              <h2 class="quiz-question-title">${q.id}. ${escapeHtml(q.question)}</h2>
              ${
                showGrade
                  ? `<span class="badge ${result.is_correct ? 'badge-teal' : 'badge-danger'}">${
                      result.is_correct ? 'Correct ✓' : 'Incorrect ✕'
                    }</span>`
                  : `<span class="badge badge-blue">Q${q.id}</span>`
              }
            </div>
            <div class="quiz-options" role="radiogroup" aria-label="Question ${q.id} options">
              ${q.options
                .map((opt, idx) => {
                  let cls = 'quiz-option';
                  if (chosen === idx) cls += ' selected';
                  if (showGrade) {
                    if (idx === result.correct_index) cls += ' correct';
                    else if (chosen === idx && chosen !== result.correct_index) cls += ' wrong';
                  }
                  return `
                    <label class="${cls}">
                      <input
                        type="radio"
                        name="question-${q.id}"
                        value="${idx}"
                        ${chosen === idx ? 'checked' : ''}
                      />
                      <span class="quiz-letter">${LETTERS[idx] || idx + 1}</span>
                      <span>${escapeHtml(opt)}</span>
                    </label>
                  `;
                })
                .join('')}
            </div>
            ${
              hasError
                ? `<div class="field-error" style="margin-top: 0.5rem;">Please select an answer for Question ${q.id}.</div>`
                : ''
            }
            ${
              showGrade
                ? `<div class="quiz-explanation"><strong>Explanation:</strong> ${escapeHtml(result.explanation)}</div>`
                : ''
            }
          </article>
        `;
      })
      .join('');
  }

  container.addEventListener('change', (e) => {
    const input = e.target;
    if (!input || input.type !== 'radio') return;
    const qId = Number(input.name.replace('question-', ''));
    selectedAnswers[qId] = Number(input.value);
    invalidQuestionIds.delete(qId);
    if (invalidQuestionIds.size === 0) {
      errorBanner.classList.add('hidden');
    }
    updateProgress();
    renderQuestions();
  });

  quizForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = API.getSessionUser();
    if (!user) return;

    const missing = questions.filter((q) => selectedAnswers[q.id] === undefined);
    if (missing.length > 0) {
      invalidQuestionIds = new Set(missing.map((q) => q.id));
      errorBanner.textContent = `Please answer all questions before submitting. Unanswered: Q${missing
        .map((q) => q.id)
        .join(', Q')}.`;
      errorBanner.classList.remove('hidden');
      renderQuestions();
      const firstMissingEl = document.getElementById(`quiz-q-${missing[0].id}`);
      if (firstMissingEl) firstMissingEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(`${missing.length} question(s) still unanswered.`, true);
      return;
    }

    errorBanner.classList.add('hidden');
    invalidQuestionIds = new Set();
    submitQuizBtn.disabled = true;
    submitQuizBtn.textContent = 'Submitting...';

    try {
      const answersPayload = questions.map((q) => ({
        question_id: q.id,
        choice: selectedAnswers[q.id]
      }));
      const data = await API.apiFetch('/api/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({ user_id: user.id, answers: answersPayload })
      });

      isSubmitted = true;
      scoreInfo = { score: data.score, total: data.total, percentage: data.percentage };
      gradedResultsMap = new Map(data.results.map((r) => [r.question_id, r]));
      updateProgress();
      renderQuestions();
      showToast('Quiz submitted and saved!');
    } catch (err) {
      errorBanner.textContent = err.message;
      errorBanner.classList.remove('hidden');
      showToast(err.message, true);
    } finally {
      submitQuizBtn.disabled = false;
      submitQuizBtn.textContent = isSubmitted ? 'Update Answers' : 'Submit Quiz';
    }
  });

  async function clearAnswers() {
    const user = API.getSessionUser();
    if (!user) return;
    try {
      await API.apiFetch(`/api/quiz/answers?user_id=${user.id}`, {
        method: 'DELETE'
      });
      selectedAnswers = {};
      gradedResultsMap = new Map();
      isSubmitted = false;
      reviewFilter = 'all';
      invalidQuestionIds = new Set();
      errorBanner.classList.add('hidden');
      syncFilterButtons();
      updateProgress();
      renderQuestions();
      showToast('Quiz answers cleared.');
    } catch (err) {
      showToast(err.message, true);
    }
  }

  clearQuizBtn.addEventListener('click', clearAnswers);
  retakeQuizBtn.addEventListener('click', clearAnswers);

  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-quiz-filter]');
    if (!btn) return;
    reviewFilter = btn.getAttribute('data-quiz-filter');
    syncFilterButtons();
    renderQuestions();
  });

  emptyBtn.addEventListener('click', () => {
    reviewFilter = 'all';
    syncFilterButtons();
    renderQuestions();
  });

  async function init() {
    const user = await API.ensureSessionUser();
    window.PortalUI.renderHeaderAuth();
    if (!user) {
      authGate.classList.remove('hidden');
      workspace.classList.add('hidden');
      clearQuizBtn.classList.add('hidden');
      heroTier.textContent = 'Sign In';
      return;
    }

    authGate.classList.add('hidden');
    workspace.classList.remove('hidden');
    clearQuizBtn.classList.remove('hidden');
    loadingBox.classList.remove('hidden');
    quizContent.classList.add('hidden');

    try {
      const data = await API.apiFetch(`/api/quiz?user_id=${user.id}`);
      questions = data.questions || [];
      selectedAnswers = {};
      (data.saved_answers || []).forEach((a) => {
        selectedAnswers[a.question_id] = a.choice;
      });
      isSubmitted = Boolean(data.submitted);
      if (isSubmitted && Array.isArray(data.results)) {
        scoreInfo = { score: data.score, total: data.total, percentage: data.percentage };
        gradedResultsMap = new Map(data.results.map((r) => [r.question_id, r]));
      }
      loadingBox.classList.add('hidden');
      quizContent.classList.remove('hidden');
      updateProgress();
      renderQuestions();
    } catch (err) {
      loadingBox.classList.add('hidden');
      quizContent.classList.remove('hidden');
      errorBanner.textContent = err.message;
      errorBanner.classList.remove('hidden');
    }
  }

  init();
})();
