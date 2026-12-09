(function () {
  const { escapeHtml, showToast, initSharedShell } = window.PortalUI;
  const API = window.PortalAPI;

  const loadingBox = document.getElementById('tips-loading');
  const tipsGrid = document.getElementById('tips-grid');
  const emptyState = document.getElementById('tips-empty-state');
  const errorBanner = document.getElementById('learn-error-banner');
  const searchInput = document.getElementById('tips-search');
  const sourceFilter = document.getElementById('tips-source-filter');
  const clearFiltersBtn = document.getElementById('clear-tips-filters-btn');
  const emptyResetBtn = document.getElementById('empty-reset-filters-btn');

  const toggleFootprintBtn = document.getElementById('toggle-footprint-btn');
  const footprintPanel = document.getElementById('footprint-panel');
  const fpBath = document.getElementById('fp-bath');
  const fpTap = document.getElementById('fp-tap');
  const fpLaundry = document.getElementById('fp-laundry');
  const fpBottle = document.getElementById('fp-bottle');
  const fpTotal = document.getElementById('fp-total-liters');
  const fpGap = document.getElementById('fp-gap-text');
  const fpBadge = document.getElementById('fp-status-badge');
  const fpRecText = document.getElementById('fp-rec-text');
  const fpPledgeTopBtn = document.getElementById('fp-pledge-top-btn');

  const toggleFormBtn = document.getElementById('toggle-tip-form-btn');
  const addTipPanel = document.getElementById('add-tip-panel');
  const cancelTipFormBtn = document.getElementById('cancel-tip-form-btn');
  const addTipForm = document.getElementById('add-tip-form');
  const saveTipBtn = document.getElementById('save-tip-btn');
  const tipFormError = document.getElementById('tip-form-error');

  const statTips = document.getElementById('stat-total-tips');
  const statPledges = document.getElementById('stat-user-pledges');
  const statLeaks = document.getElementById('stat-open-leaks');
  const heroTipsCount = document.getElementById('hero-tips-count');

  let allSourcesLoaded = false;
  let pledgedTipIds = new Set();
  let searchTimer = null;
  let recommendedTipId = 2;

  initSharedShell();

  function updateFootprint() {
    const bath = Number(fpBath.value);
    const tap = Number(fpTap.value);
    const laundry = Number(fpLaundry.value);
    const bottle = Number(fpBottle.value);
    const total = bath + tap + laundry + bottle;

    fpTotal.textContent = `${total} L/day`;
    document.getElementById('fp-seg-bath').style.width = `${(bath / total) * 100}%`;
    document.getElementById('fp-seg-tap').style.width = `${(tap / total) * 100}%`;
    document.getElementById('fp-seg-laundry').style.width = `${(laundry / total) * 100}%`;
    document.getElementById('fp-seg-bottle').style.width = `${(bottle / total) * 100}%`;

    if (total <= 100) {
      fpBadge.textContent = 'Eco Champion ✓';
      fpBadge.className = 'badge badge-teal';
      fpGap.textContent = `${100 - total} L below the 100 L/day campus goal!`;
    } else if (total <= 130) {
      fpBadge.textContent = 'Moderate Usage';
      fpBadge.className = 'badge badge-warning';
      fpGap.textContent = `${total - 100} L above the 100 L/day campus goal.`;
    } else {
      fpBadge.textContent = 'High Usage — Easy Savings Available';
      fpBadge.className = 'badge badge-danger';
      fpGap.textContent = `${total - 100} L above the 100 L/day campus goal.`;
    }

    // Identify biggest waste opportunity -> link to matching tip ID
    if (bath >= 90) {
      recommendedTipId = 2;
      fpRecText.innerHTML = 'Biggest impact: Switch to a 15L bucket bath to save <strong>~65 L/day</strong>!';
    } else if (laundry >= 40) {
      recommendedTipId = 4;
      fpRecText.innerHTML = 'Biggest impact: Run hostel washing machines on full shared loads to save <strong>~25 L/day</strong>!';
    } else if (tap >= 16) {
      recommendedTipId = 1;
      fpRecText.innerHTML = 'Biggest impact: Close the tap while brushing to save <strong>~12 L/day</strong>!';
    } else if (bottle >= 14) {
      recommendedTipId = 8;
      fpRecText.innerHTML = 'Biggest impact: Refill bottles with only what you drink to save <strong>~6 L/day</strong>!';
    } else {
      recommendedTipId = 5;
      fpRecText.innerHTML = 'Great habits! Level up by reusing RO reject water for corridor cleaning (<strong>~40 L/day</strong>).';
    }

    if (pledgedTipIds.has(recommendedTipId)) {
      fpPledgeTopBtn.textContent = 'Already Pledged ✓';
      fpPledgeTopBtn.disabled = true;
    } else {
      fpPledgeTopBtn.textContent = 'Pledge This Tip';
      fpPledgeTopBtn.disabled = false;
    }
  }

  [fpBath, fpTap, fpLaundry, fpBottle].forEach((el) => el.addEventListener('change', updateFootprint));
  toggleFootprintBtn.addEventListener('click', () => {
    footprintPanel.classList.toggle('hidden');
  });

  fpPledgeTopBtn.addEventListener('click', async () => {
    const user = API.getSessionUser();
    if (!user) {
      showToast('Sign in required to pledge a tip.', true);
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 650);
      return;
    }
    fpPledgeTopBtn.disabled = true;
    try {
      await API.apiFetch('/api/pledges', {
        method: 'POST',
        body: JSON.stringify({ user_id: user.id, tip_id: recommendedTipId })
      });
      pledgedTipIds.add(recommendedTipId);
      statPledges.textContent = String(pledgedTipIds.size);
      updateFootprint();
      await fetchAndRenderTips();
      showToast('Top saving tip pledged!');
    } catch (err) {
      fpPledgeTopBtn.disabled = false;
      showToast(err.message, true);
    }
  });

  function showPageError(message) {
    if (!message) {
      errorBanner.classList.add('hidden');
      errorBanner.textContent = '';
      return;
    }
    errorBanner.textContent = message;
    errorBanner.classList.remove('hidden');
  }

  function populateSourceOptions(tips) {
    if (allSourcesLoaded) return;
    const sources = Array.from(new Set(tips.map((t) => t.source))).sort();
    sourceFilter.innerHTML =
      '<option value="all">All Sources</option>' +
      sources.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    allSourcesLoaded = true;
  }

  async function loadSummaryStats() {
    const user = API.getSessionUser();
    try {
      const leaksData = await API.apiFetch('/api/leaks');
      statLeaks.textContent = String(
        leaksData.summary.reported + leaksData.summary.in_progress
      );

      if (user) {
        const pledgesData = await API.apiFetch(`/api/pledges?user_id=${user.id}`);
        pledgedTipIds = new Set(pledgesData.pledges.map((p) => p.tip_id));
        statPledges.textContent = String(pledgesData.summary.total);
      } else {
        pledgedTipIds = new Set();
        statPledges.textContent = '—';
      }
      updateFootprint();
    } catch (_) {
      // Non-blocking
    }
  }

  function renderTips(tips) {
    loadingBox.classList.add('hidden');

    if (tips.length === 0) {
      tipsGrid.innerHTML = '';
      tipsGrid.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    tipsGrid.classList.remove('hidden');

    tipsGrid.innerHTML = tips
      .map((tip) => {
        const isPledged = pledgedTipIds.has(tip.id);
        const liters = tip.liters_per_day || 15;
        return `
          <article class="card ${isPledged ? 'card-pledged' : ''}">
            <div class="card-header">
              <h2 class="card-title">${escapeHtml(tip.title)}</h2>
              <span class="badge badge-blue">💧 +${liters} L/day</span>
            </div>
            <p class="card-body">${escapeHtml(tip.action)}</p>
            <div class="card-footer">
              <span class="badge badge-teal" title="Source">${escapeHtml(tip.source)}</span>
              ${
                isPledged
                  ? `<a class="btn btn-success btn-sm" href="pledges.html">Pledged ✓</a>`
                  : `<button class="btn btn-primary btn-sm pledge-btn" type="button" data-tip-id="${tip.id}">Pledge this</button>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function fetchAndRenderTips() {
    showPageError('');
    loadingBox.classList.remove('hidden');
    tipsGrid.classList.add('hidden');
    emptyState.classList.add('hidden');

    const q = searchInput.value.trim();
    const source = sourceFilter.value || 'all';
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (source !== 'all') params.set('source', source);

    try {
      const data = await API.apiFetch(`/api/tips?${params.toString()}`);
      if (!q && source === 'all') {
        populateSourceOptions(data.tips);
        statTips.textContent = String(data.tips.length);
        heroTipsCount.textContent = `${data.tips.length} Tips`;
      }
      renderTips(data.tips);
    } catch (err) {
      loadingBox.classList.add('hidden');
      showPageError(err.message);
    }
  }

  tipsGrid.addEventListener('click', async (e) => {
    const btn = e.target.closest('.pledge-btn');
    if (!btn) return;
    showPageError('');

    const user = API.getSessionUser();
    if (!user) {
      showPageError('Please sign in first to pledge a conservation tip.');
      showToast('Sign in required to take a pledge.', true);
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 650);
      return;
    }

    const tipId = Number(btn.getAttribute('data-tip-id'));
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      await API.apiFetch('/api/pledges', {
        method: 'POST',
        body: JSON.stringify({ user_id: user.id, tip_id: tipId })
      });
      pledgedTipIds.add(tipId);
      statPledges.textContent = String(pledgedTipIds.size);
      updateFootprint();
      showToast(`Pledge added for ${user.name}!`);
      await fetchAndRenderTips();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Pledge this';
      showPageError(err.message);
      showToast(err.message, true);
    }
  });

  function resetFilters() {
    searchInput.value = '';
    sourceFilter.value = 'all';
    fetchAndRenderTips();
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(fetchAndRenderTips, 220);
  });
  sourceFilter.addEventListener('change', fetchAndRenderTips);
  clearFiltersBtn.addEventListener('click', resetFilters);
  emptyResetBtn.addEventListener('click', resetFilters);

  function clearTipFormErrors() {
    tipFormError.classList.add('hidden');
    tipFormError.textContent = '';
    ['tip-title', 'tip-source', 'tip-action'].forEach((id) => {
      const el = document.getElementById(id);
      const err = document.getElementById(`${id}-error`);
      if (el) el.classList.remove('is-invalid');
      if (err) err.textContent = '';
    });
  }

  toggleFormBtn.addEventListener('click', () => {
    addTipPanel.classList.toggle('hidden');
    clearTipFormErrors();
  });

  cancelTipFormBtn.addEventListener('click', () => {
    addTipForm.reset();
    clearTipFormErrors();
    addTipPanel.classList.add('hidden');
  });

  addTipForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearTipFormErrors();

    const titleEl = document.getElementById('tip-title');
    const sourceEl = document.getElementById('tip-source');
    const actionEl = document.getElementById('tip-action');
    const litersEl = document.getElementById('tip-liters');

    const title = titleEl.value.trim();
    const source = sourceEl.value.trim();
    const action = actionEl.value.trim();
    const liters_per_day = Number(litersEl ? litersEl.value : 15) || 15;

    let hasError = false;
    if (title.length < 4) {
      titleEl.classList.add('is-invalid');
      document.getElementById('tip-title-error').textContent = 'Enter at least 4 characters for title.';
      hasError = true;
    }
    if (source.length < 2) {
      sourceEl.classList.add('is-invalid');
      document.getElementById('tip-source-error').textContent = 'Enter a source or campus club name.';
      hasError = true;
    }
    if (action.length < 10) {
      actionEl.classList.add('is-invalid');
      document.getElementById('tip-action-error').textContent = 'Describe the action in at least 10 characters.';
      hasError = true;
    }

    if (hasError) {
      tipFormError.textContent = 'Please fix the highlighted fields before adding a tip.';
      tipFormError.classList.remove('hidden');
      return;
    }

    saveTipBtn.disabled = true;
    saveTipBtn.textContent = 'Saving...';
    try {
      await API.apiFetch('/api/tips', {
        method: 'POST',
        body: JSON.stringify({ title, action, source, liters_per_day })
      });
      addTipForm.reset();
      addTipPanel.classList.add('hidden');
      allSourcesLoaded = false;
      await fetchAndRenderTips();
      showToast('New conservation tip added!');
    } catch (err) {
      tipFormError.textContent = err.message;
      tipFormError.classList.remove('hidden');
    } finally {
      saveTipBtn.disabled = false;
      saveTipBtn.textContent = 'Add Tip to Portal';
    }
  });

  async function init() {
    await API.ensureSessionUser();
    window.PortalUI.renderHeaderAuth();
    updateFootprint();
    await loadSummaryStats();
    await fetchAndRenderTips();
  }

  init();
})();
