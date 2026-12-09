(function () {
  const { escapeHtml, showToast, initSharedShell } = window.PortalUI;
  const API = window.PortalAPI;

  const authGate = document.getElementById('pledges-auth-gate');
  const workspace = document.getElementById('pledges-workspace');
  const pageErrorBanner = document.getElementById('pledges-error-banner');
  const userSubtitle = document.getElementById('pledges-user-subtitle');
  const heroRate = document.getElementById('hero-pledge-rate');
  const heroLiters = document.getElementById('hero-pledge-liters');
  const statTotal = document.getElementById('stat-pledges-total');
  const statDone = document.getElementById('stat-pledges-done');
  const statActive = document.getElementById('stat-pledges-active');
  const statRate = document.getElementById('stat-pledges-rate');
  const progressText = document.getElementById('pledge-progress-text');
  const progressBadge = document.getElementById('pledge-progress-badge');
  const progressBar = document.getElementById('pledge-progress-bar');

  const aiRecLabel = document.getElementById('ai-rec-label');
  const aiRecSubtitle = document.getElementById('ai-rec-subtitle');
  const aiRecsLoading = document.getElementById('ai-recs-loading');
  const aiRecsGrid = document.getElementById('ai-recs-grid');
  const refreshAiBtn = document.getElementById('refresh-ai-recs-btn');

  const addPledgeForm = document.getElementById('add-pledge-form');
  const tipSelect = document.getElementById('pledge-tip-select');
  const startDateInput = document.getElementById('pledge-start-date');
  const formError = document.getElementById('pledge-form-error');
  const tipError = document.getElementById('pledge-tip-error');
  const dateError = document.getElementById('pledge-date-error');
  const commitBtn = document.getElementById('commit-pledge-btn');
  const resetFormBtn = document.getElementById('reset-pledge-form-btn');

  const filterTabs = document.getElementById('pledges-filter-tabs');
  const pledgesLoading = document.getElementById('pledges-loading');
  const pledgesGrid = document.getElementById('pledges-grid');
  const emptyState = document.getElementById('pledges-empty-state');
  const emptyTitle = document.getElementById('pledges-empty-title');
  const emptyDesc = document.getElementById('pledges-empty-desc');
  const emptyActionBtn = document.getElementById('pledges-empty-action-btn');

  let activeFilter = 'all';
  let allTips = [];
  let userPledges = [];

  initSharedShell();

  function setDefaultDate() {
    if (!startDateInput.value) {
      startDateInput.value = new Date().toISOString().slice(0, 10);
    }
  }

  function clearFormErrors() {
    formError.classList.add('hidden');
    formError.textContent = '';
    tipSelect.classList.remove('is-invalid');
    startDateInput.classList.remove('is-invalid');
    tipError.textContent = '';
    dateError.textContent = '';
  }

  function populateTipDropdown() {
    const pledgedTipIds = new Set(userPledges.map((p) => p.tip_id));
    const availableTips = allTips.filter((t) => !pledgedTipIds.has(t.id));

    if (availableTips.length === 0) {
      tipSelect.innerHTML = '<option value="">All available tips are already pledged!</option>';
      return;
    }

    tipSelect.innerHTML =
      '<option value="">-- Select a tip --</option>' +
      availableTips
        .map((t) => `<option value="${t.id}">#${t.id} — ${escapeHtml(t.title)}</option>`)
        .join('');
  }

  function renderPledges(summary) {
    const user = API.getSessionUser();
    if (!user) return;

    userSubtitle.textContent = `Tracking commitments for ${user.name} (${user.role}).`;
    statTotal.textContent = String(summary.total);
    statDone.textContent = String(summary.completed);
    statActive.textContent = String(summary.active);
    statRate.textContent = `${summary.rate}%`;
    heroRate.textContent = `${summary.rate}% Goal Completion`;
    progressText.textContent = `${summary.completed} of ${summary.total} pledges completed`;
    progressBadge.textContent = `${summary.rate}%`;
    progressBar.style.width = `${summary.rate}%`;

    const filtered = userPledges.filter((p) => {
      if (activeFilter === 'active') return !p.completed;
      if (activeFilter === 'completed') return p.completed;
      return true;
    });

    pledgesLoading.classList.add('hidden');

    if (filtered.length === 0) {
      pledgesGrid.innerHTML = '';
      pledgesGrid.classList.add('hidden');
      emptyState.classList.remove('hidden');

      if (userPledges.length === 0) {
        emptyTitle.textContent = `${user.name} has no pledges yet`;
        emptyDesc.textContent = 'Select a tip above or take an AI recommendation to start your first habit.';
        emptyActionBtn.classList.add('hidden');
      } else {
        emptyTitle.textContent = `No ${activeFilter} pledges`;
        emptyDesc.textContent = `You have ${userPledges.length} pledge(s), but none in "${activeFilter}".`;
        emptyActionBtn.classList.remove('hidden');
      }
      return;
    }

    emptyState.classList.add('hidden');
    pledgesGrid.classList.remove('hidden');

    pledgesGrid.innerHTML = filtered
      .map((pledge) => {
        const tip = pledge.tip;
        return `
          <article class="card ${pledge.completed ? 'card-pledged' : ''}">
            <div class="card-header">
              <h2 class="card-title">${escapeHtml(tip.title)}</h2>
              <span class="badge ${pledge.completed ? 'badge-teal' : 'badge-warning'}">
                ${pledge.completed ? 'Completed ✓' : 'Active'}
              </span>
            </div>
            <p class="card-body">${escapeHtml(tip.action)}</p>
            <div style="font-size: 0.84rem; color: var(--text-muted);">
              Started: <strong>${escapeHtml(pledge.start_date)}</strong> · Source: ${escapeHtml(tip.source)} · <strong>+${tip.liters_per_day || 15} L/day</strong>
            </div>
            <div class="card-footer">
              <button
                class="btn btn-sm ${pledge.completed ? 'btn-outline' : 'btn-success'} toggle-pledge-btn"
                type="button"
                data-tip-id="${pledge.tip_id}"
              >
                ${pledge.completed ? 'Reopen Pledge' : 'Mark completed'}
              </button>
              <button
                class="btn btn-sm btn-danger remove-pledge-btn"
                type="button"
                data-tip-id="${pledge.tip_id}"
              >
                Remove
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function loadAiRecommendations() {
    const user = API.getSessionUser();
    if (!user) return;
    aiRecsLoading.classList.remove('hidden');
    aiRecsGrid.classList.add('hidden');

    try {
      const data = await API.apiFetch('/api/ai/suggest', {
        method: 'POST',
        body: JSON.stringify({ mode: 'pledge_recommendations', user_id: user.id })
      });

      aiRecLabel.textContent = `✨ ${data.ai_label} (${data.provider})`;
      aiRecSubtitle.textContent =
        data.based_on_wrong_count > 0
          ? `Tailored from ${data.based_on_wrong_count} incorrect quiz answer(s).`
          : 'Starter high-impact hostel recommendations based on your current pledges.';

      const pledgedIds = new Set(userPledges.map((p) => p.tip_id));
      aiRecsLoading.classList.add('hidden');
      aiRecsGrid.classList.remove('hidden');

      if (!data.recommendations || data.recommendations.length === 0) {
        aiRecsGrid.innerHTML = '<p style="margin:0;">All available tips are already pledged!</p>';
        return;
      }

      aiRecsGrid.innerHTML = data.recommendations
        .map((rec) => {
          const alreadyPledged = pledgedIds.has(rec.tip_id);
          return `
            <article class="card">
              <div class="card-header">
                <h3 class="card-title">${escapeHtml(rec.title)}</h3>
                <span class="badge badge-blue">Tip #${rec.tip_id}</span>
              </div>
              <p class="card-body">${escapeHtml(rec.action)}</p>
              <div style="font-size: 0.82rem; color: var(--brand-teal); font-weight: 600;">
                ${escapeHtml(rec.reason)}
              </div>
              <div class="card-footer">
                <span class="badge badge-teal">${escapeHtml(rec.source)}</span>
                ${
                  alreadyPledged
                    ? `<span class="badge badge-teal">Already Pledged ✓</span>`
                    : `<button type="button" class="btn btn-primary btn-sm ai-pledge-btn" data-tip-id="${rec.tip_id}">Pledge this</button>`
                }
              </div>
            </article>
          `;
        })
        .join('');
    } catch (err) {
      aiRecsLoading.classList.add('hidden');
      aiRecSubtitle.textContent = `Could not load AI picks: ${err.message}`;
    }
  }

  async function refreshData() {
    const user = API.getSessionUser();
    if (!user) return;

    pledgesLoading.classList.remove('hidden');
    pledgesGrid.classList.add('hidden');
    pageErrorBanner.classList.add('hidden');

    try {
      const [tipsRes, pledgesRes, impactRes] = await Promise.all([
        API.apiFetch('/api/tips'),
        API.apiFetch(`/api/pledges?user_id=${user.id}`),
        API.apiFetch(`/api/impact?user_id=${user.id}`)
      ]);
      allTips = tipsRes.tips || [];
      userPledges = pledgesRes.pledges || [];
      if (heroLiters && impactRes.user) {
        heroLiters.textContent = `${impactRes.user.liters_saved_per_day} L/day`;
      }
      populateTipDropdown();
      renderPledges(pledgesRes.summary);
      await loadAiRecommendations();
    } catch (err) {
      pledgesLoading.classList.add('hidden');
      aiRecsLoading.classList.add('hidden');
      aiRecSubtitle.textContent = 'Recommendations unavailable until pledges load.';
      pageErrorBanner.textContent = err.message;
      pageErrorBanner.classList.remove('hidden');
    }
  }

  addPledgeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors();

    const tipId = tipSelect.value;
    const startDate = startDateInput.value;
    let hasError = false;

    if (!tipId) {
      tipSelect.classList.add('is-invalid');
      tipError.textContent = 'Please select a conservation tip.';
      hasError = true;
    }
    if (!startDate) {
      startDateInput.classList.add('is-invalid');
      dateError.textContent = 'Please pick a valid start date.';
      hasError = true;
    }

    if (hasError) {
      formError.textContent = 'Unable to create pledge. Please fix the highlighted fields.';
      formError.classList.remove('hidden');
      return;
    }

    const user = API.getSessionUser();
    commitBtn.disabled = true;
    commitBtn.textContent = 'Saving...';
    try {
      await API.apiFetch('/api/pledges', {
        method: 'POST',
        body: JSON.stringify({ user_id: user.id, tip_id: Number(tipId), start_date: startDate })
      });
      addPledgeForm.reset();
      setDefaultDate();
      showToast('Pledge added to your tracker!');
      await refreshData();
    } catch (err) {
      formError.textContent = err.message;
      formError.classList.remove('hidden');
      showToast(err.message, true);
    } finally {
      commitBtn.disabled = false;
      commitBtn.textContent = 'Commit to Pledge';
    }
  });

  aiRecsGrid.addEventListener('click', async (e) => {
    const btn = e.target.closest('.ai-pledge-btn');
    if (!btn) return;
    const user = API.getSessionUser();
    if (!user) return;
    const tipId = Number(btn.getAttribute('data-tip-id'));
    btn.disabled = true;
    btn.textContent = 'Saving...';
    try {
      await API.apiFetch('/api/pledges', {
        method: 'POST',
        body: JSON.stringify({ user_id: user.id, tip_id: tipId })
      });
      showToast('AI-recommended tip pledged!');
      await refreshData();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Pledge this';
      showToast(err.message, true);
    }
  });

  refreshAiBtn.addEventListener('click', loadAiRecommendations);

  resetFormBtn.addEventListener('click', () => {
    addPledgeForm.reset();
    setDefaultDate();
    clearFormErrors();
  });

  filterTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pledge-filter]');
    if (!btn) return;
    activeFilter = btn.getAttribute('data-pledge-filter');
    filterTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    const total = userPledges.length;
    const completed = userPledges.filter((p) => p.completed).length;
    renderPledges({
      total,
      completed,
      active: total - completed,
      rate: total ? Math.round((completed / total) * 100) : 0
    });
  });

  emptyActionBtn.addEventListener('click', () => {
    activeFilter = 'all';
    filterTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-pledge-filter') === 'all');
    });
    const total = userPledges.length;
    const completed = userPledges.filter((p) => p.completed).length;
    renderPledges({
      total,
      completed,
      active: total - completed,
      rate: total ? Math.round((completed / total) * 100) : 0
    });
  });

  pledgesGrid.addEventListener('click', async (e) => {
    const user = API.getSessionUser();
    if (!user) return;

    const toggleBtn = e.target.closest('.toggle-pledge-btn');
    if (toggleBtn) {
      const tipId = Number(toggleBtn.getAttribute('data-tip-id'));
      toggleBtn.disabled = true;
      try {
        const res = await API.apiFetch(`/api/pledges/${tipId}/complete`, {
          method: 'PATCH',
          body: JSON.stringify({ user_id: user.id })
        });
        showToast(res.pledge.completed ? 'Pledge marked completed!' : 'Pledge reopened.');
        await refreshData();
      } catch (err) {
        toggleBtn.disabled = false;
        showToast(err.message, true);
      }
      return;
    }

    const removeBtn = e.target.closest('.remove-pledge-btn');
    if (removeBtn) {
      const tipId = Number(removeBtn.getAttribute('data-tip-id'));
      removeBtn.disabled = true;
      try {
        await API.apiFetch(`/api/pledges/${tipId}?user_id=${user.id}`, {
          method: 'DELETE'
        });
        showToast('Pledge removed.');
        await refreshData();
      } catch (err) {
        removeBtn.disabled = false;
        showToast(err.message, true);
      }
    }
  });

  async function init() {
    const user = await API.ensureSessionUser();
    window.PortalUI.renderHeaderAuth();
    if (!user) {
      authGate.classList.remove('hidden');
      workspace.classList.add('hidden');
      heroRate.textContent = 'Sign In';
      userSubtitle.textContent = 'Sign in to view and track your campus water conservation pledges.';
      return;
    }
    authGate.classList.add('hidden');
    workspace.classList.remove('hidden');
    setDefaultDate();
    refreshData();
  }

  init();
})();
