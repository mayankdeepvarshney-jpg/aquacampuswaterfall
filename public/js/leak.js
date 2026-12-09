(function () {
  const { escapeHtml, getInitials, showToast, initSharedShell } = window.PortalUI;
  const API = window.PortalAPI;

  const noticesStrip = document.getElementById('leak-notices-strip');
  const heroFixed = document.getElementById('hero-fixed-count');
  const heroUrgent = document.getElementById('hero-urgent-count');
  const statTotal = document.getElementById('stat-leaks-total');
  const statReported = document.getElementById('stat-leaks-reported');
  const statProgress = document.getElementById('stat-leaks-progress');
  const statFixed = document.getElementById('stat-leaks-fixed');

  // QR Poster elements
  const toggleQrBtn = document.getElementById('toggle-qr-panel-btn');
  const qrPanel = document.getElementById('qr-generator-panel');
  const closeQrBtn = document.getElementById('close-qr-panel-btn');
  const qrLocInput = document.getElementById('qr-location-input');
  const generateQrBtn = document.getElementById('generate-qr-btn');
  const openQrLinkBtn = document.getElementById('open-qr-link-btn');
  const copyQrLinkBtn = document.getElementById('copy-qr-link-btn');
  const printQrBtn = document.getElementById('print-qr-btn');
  const qrLanHint = document.getElementById('qr-lan-hint');
  const qrPosterTitle = document.getElementById('qr-poster-title');
  const qrSvgHolder = document.getElementById('qr-svg-holder');
  const qrUrlPreview = document.getElementById('qr-url-preview');
  const qrPrefillBadge = document.getElementById('qr-prefill-badge');

  let lanOrigin = null;

  // Volunteer notice broadcast elements
  const toggleNoticeBtn = document.getElementById('toggle-notice-panel-btn');
  const noticePanel = document.getElementById('volunteer-notice-panel');
  const closeNoticeBtn = document.getElementById('close-notice-panel-btn');
  const noticeForm = document.getElementById('notice-broadcast-form');
  const noticeError = document.getElementById('notice-form-error');
  const publishNoticeBtn = document.getElementById('publish-notice-btn');

  // Leak form elements
  const form = document.getElementById('report-leak-form');
  const reporterCard = document.getElementById('leak-reporter-card');
  const locationInput = document.getElementById('leak-location');
  const descriptionInput = document.getElementById('leak-description');
  const locationError = document.getElementById('leak-location-error');
  const descriptionError = document.getElementById('leak-description-error');
  const formError = document.getElementById('leak-form-error');
  const formSuccess = document.getElementById('leak-form-success');
  const submitBtn = document.getElementById('submit-leak-btn');
  const clearFormBtn = document.getElementById('clear-leak-form-btn');
  const presetsWrap = document.getElementById('location-presets');
  const attachGpsBtn = document.getElementById('attach-gps-btn');
  const clearGpsBtn = document.getElementById('clear-gps-btn');
  const gpsStatusText = document.getElementById('gps-status-text');

  const trackQrModal = document.getElementById('track-qr-modal');
  const closeTrackQrBtn = document.getElementById('close-track-qr-btn');
  const trackQrTitle = document.getElementById('track-qr-title');
  const trackQrCoords = document.getElementById('track-qr-coords');
  const trackQrSvg = document.getElementById('track-qr-svg');
  const trackQrMapsLink = document.getElementById('track-qr-maps-link');
  const trackQrCopyBtn = document.getElementById('track-qr-copy-btn');

  let attachedGps = null;
  let currentLeaksCache = [];

  const aiBtn = document.getElementById('ai-suggest-leak-btn');
  const aiBox = document.getElementById('ai-leak-box');
  const aiBadge = document.getElementById('ai-leak-badge');
  const aiSeverity = document.getElementById('ai-leak-severity');
  const aiCategory = document.getElementById('ai-leak-category');
  const aiAction = document.getElementById('ai-leak-action');

  const volunteerBanner = document.getElementById('volunteer-note-banner');
  const searchInput = document.getElementById('leaks-search');
  const statusFilter = document.getElementById('leaks-status-filter');
  const mineOnlyCheckbox = document.getElementById('leaks-mine-only');
  const resetFiltersBtn = document.getElementById('reset-leaks-filters-btn');
  const emptyResetBtn = document.getElementById('leaks-empty-reset-btn');

  const leaksLoading = document.getElementById('leaks-loading');
  const leaksErrorBanner = document.getElementById('leaks-error-banner');
  const leaksList = document.getElementById('leaks-list');
  const emptyState = document.getElementById('leaks-empty-state');

  let searchTimer = null;

  initSharedShell();

  function statusBadgeClass(status) {
    if (status === 'Fixed') return 'badge-teal';
    if (status === 'In Progress') return 'badge-warning';
    return 'badge-danger';
  }

  function severityBadgeClass(sev) {
    if (sev === 'high') return 'badge-danger';
    if (sev === 'medium') return 'badge-warning';
    return 'badge-teal';
  }

  function renderStepper(status) {
    const order = ['Reported', 'In Progress', 'Fixed'];
    const idx = order.indexOf(status);
    return `
      <div class="leak-stepper" aria-label="Repair timeline">
        ${order
          .map((step, i) => {
            const cls = i < idx || (i === idx && status === 'Fixed') ? 'done' : i === idx ? 'active' : '';
            return `<span class="leak-step ${cls}">${i < idx || status === 'Fixed' ? '✓' : i + 1}. ${step}</span>`;
          })
          .join('<span>→</span>')}
      </div>
    `;
  }

  function clearFormFeedback() {
    formError.classList.add('hidden');
    formError.textContent = '';
    formSuccess.classList.add('hidden');
    formSuccess.textContent = '';
    locationInput.classList.remove('is-invalid');
    descriptionInput.classList.remove('is-invalid');
    locationError.textContent = '';
    descriptionError.textContent = '';
  }

  // QR Poster Generation
  async function loadNetworkOrigin() {
    const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!isLocalhost) return;
    try {
      const info = await API.apiFetch('/api/network-info');
      if (info && info.lan_ip) {
        const portPart = window.location.port ? `:${window.location.port}` : '';
        lanOrigin = `${window.location.protocol}//${info.lan_ip}${portPart}`;
      }
    } catch (_) {}
  }

  function getQrTargetUrl() {
    const loc = qrLocInput.value.trim() || 'Hostel B, 2nd floor washroom';
    const origin = lanOrigin || window.location.origin;
    return `${origin}/leak.html?loc=${encodeURIComponent(loc)}`;
  }

  function getPcTestUrl() {
    const loc = qrLocInput.value.trim() || 'Hostel B, 2nd floor washroom';
    return `${window.location.origin}/leak.html?loc=${encodeURIComponent(loc)}`;
  }

  async function renderQrPoster() {
    if (!lanOrigin) await loadNetworkOrigin();
    const loc = qrLocInput.value.trim() || 'Hostel B, 2nd floor washroom';
    const qrUrl = getQrTargetUrl();
    const pcUrl = getPcTestUrl();
    qrPosterTitle.textContent = loc;
    qrUrlPreview.textContent = qrUrl;
    qrUrlPreview.href = pcUrl;
    if (openQrLinkBtn) openQrLinkBtn.href = pcUrl;

    if (lanOrigin && qrLanHint) {
      qrLanHint.innerHTML = `<span>📱 <strong>Phone-ready Wi-Fi URL active:</strong> QR uses your PC's Wi-Fi IP (<code>${escapeHtml(
        lanOrigin
      )}</code>) so phones on the same Wi-Fi can scan it directly. On this PC, click <strong>Open Link ↗</strong>.</span>`;
      qrLanHint.classList.remove('hidden');
    }

    try {
      qrSvgHolder.innerHTML = window.AquaQR.toSvg(qrUrl, 185);
    } catch (err) {
      qrSvgHolder.innerHTML = `<span class="field-error">${escapeHtml(err.message)}</span>`;
    }
  }

  toggleQrBtn.addEventListener('click', () => {
    qrPanel.classList.toggle('hidden');
    if (!qrPanel.classList.contains('hidden')) renderQrPoster();
  });
  closeQrBtn.addEventListener('click', () => qrPanel.classList.add('hidden'));
  generateQrBtn.addEventListener('click', renderQrPoster);
  printQrBtn.addEventListener('click', () => {
    renderQrPoster();
    window.print();
  });
  copyQrLinkBtn.addEventListener('click', async () => {
    const url = getQrTargetUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast('Quick report URL copied!');
    } catch (_) {
      showToast(url);
    }
  });

  // Pre-fill from QR ?loc= query parameter
  function applyQrPrefillFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const loc = params.get('loc');
    if (loc && loc.trim()) {
      locationInput.value = loc.trim();
      qrPrefillBadge.classList.remove('hidden');
      descriptionInput.focus();
      showToast(`Location pre-filled: ${loc.trim()}`);
    }
  }

  // Campus Notices
  async function fetchNotices() {
    const user = API.getSessionUser();
    const isVolunteer = user && user.role === 'volunteer';
    try {
      const data = await API.apiFetch('/api/alerts');
      const alerts = data.alerts || [];
      if (alerts.length === 0) {
        noticesStrip.classList.add('hidden');
        noticesStrip.innerHTML = '';
        return;
      }
      noticesStrip.classList.remove('hidden');
      noticesStrip.innerHTML = alerts
        .map(
          (a) => `
          <article class="notice-card ${a.type === 'drive' ? 'notice-drive' : 'notice-maintenance'}">
            <div>
              <div style="font-weight: 700; color: var(--brand-navy);">
                ${a.type === 'drive' ? '🌿 Eco-Drive:' : '📢 Maintenance Notice:'} ${escapeHtml(a.title)}
              </div>
              <div style="font-size: 0.9rem; color: var(--text-secondary); margin-top: 0.15rem;">
                ${escapeHtml(a.message)}
              </div>
              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 0.25rem;">
                Posted by ${escapeHtml(a.author_name)} on ${escapeHtml(a.created_at)}
              </div>
            </div>
            ${
              isVolunteer
                ? `<button type="button" class="btn btn-sm btn-danger delete-notice-btn" data-alert-id="${a.id}">Remove</button>`
                : `<span class="badge badge-blue">${escapeHtml(a.created_at)}</span>`
            }
          </article>
        `
        )
        .join('');
    } catch (_) {}
  }

  toggleNoticeBtn.addEventListener('click', () => noticePanel.classList.toggle('hidden'));
  closeNoticeBtn.addEventListener('click', () => noticePanel.classList.add('hidden'));

  noticeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    noticeError.classList.add('hidden');
    const user = API.getSessionUser();
    if (!user || user.role !== 'volunteer') return;

    const title = document.getElementById('notice-title').value.trim();
    const message = document.getElementById('notice-message').value.trim();
    const type = document.getElementById('notice-type').value;

    if (title.length < 4 || message.length < 8) {
      noticeError.textContent = 'Enter a title (4+ chars) and details (8+ chars).';
      noticeError.classList.remove('hidden');
      return;
    }

    let pw = API.getVolunteerPassword();
    if (!pw) {
      pw = window.prompt('Enter Volunteer Password to broadcast notice:') || '';
      if (!pw) return;
      API.setVolunteerPassword(pw);
    }

    publishNoticeBtn.disabled = true;
    try {
      await API.apiFetch('/api/alerts', {
        method: 'POST',
        headers: { 'x-volunteer-password': pw },
        body: JSON.stringify({ user_id: user.id, title, message, type })
      });
      noticeForm.reset();
      noticePanel.classList.add('hidden');
      showToast('Campus notice published!');
      await fetchNotices();
    } catch (err) {
      if (err.status === 401) API.setVolunteerPassword('');
      noticeError.textContent = err.message;
      noticeError.classList.remove('hidden');
    } finally {
      publishNoticeBtn.disabled = false;
    }
  });

  noticesStrip.addEventListener('click', async (e) => {
    const btn = e.target.closest('.delete-notice-btn');
    if (!btn) return;
    const user = API.getSessionUser();
    if (!user) return;
    let pw = API.getVolunteerPassword();
    if (!pw) {
      pw = window.prompt('Enter Volunteer Password to remove notice:') || '';
      if (!pw) return;
      API.setVolunteerPassword(pw);
    }
    const alertId = Number(btn.getAttribute('data-alert-id'));
    try {
      await API.apiFetch(`/api/alerts/${alertId}?user_id=${user.id}`, {
        method: 'DELETE',
        headers: { 'x-volunteer-password': pw }
      });
      showToast('Campus notice removed.');
      await fetchNotices();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  function renderReporterAndRoleBanner() {
    const user = API.getSessionUser();
    if (user) {
      reporterCard.innerHTML = `
        <span class="reporter-chip-avatar">${escapeHtml(getInitials(user.name))}</span>
        <div>
          <div class="reporter-chip-name">${escapeHtml(user.name)}</div>
          <div class="reporter-chip-meta">${escapeHtml(user.role)} · ${escapeHtml(user.hostel || 'Campus')}</div>
        </div>
      `;
      if (user.role === 'volunteer') {
        toggleNoticeBtn.classList.remove('hidden');
        volunteerBanner.innerHTML =
          '<span><strong>Volunteer Mode Active:</strong> Urgent leaks appear first. You can update repair statuses and broadcast campus notices.</span>';
      } else {
        toggleNoticeBtn.classList.add('hidden');
        volunteerBanner.innerHTML =
          '<span>Status updates (Reported / In Progress / Fixed) are restricted to <strong>Sustainability Volunteers</strong>. <a href="login.html">Switch to Volunteer</a></span>';
      }
      volunteerBanner.classList.remove('hidden');
    } else {
      toggleNoticeBtn.classList.add('hidden');
      reporterCard.innerHTML = `
        <span class="reporter-chip-avatar">?</span>
        <div>
          <div class="reporter-chip-name">Guest (Not Signed In)</div>
          <div class="reporter-chip-meta"><a href="login.html">Sign in here</a> to submit or confirm leaks</div>
        </div>
      `;
      volunteerBanner.innerHTML =
        '<span><a href="login.html">Sign in</a> as a Student to report/confirm leaks, or as a Volunteer to update repair status.</span>';
      volunteerBanner.classList.remove('hidden');
    }
  }

  function renderSummary(summary) {
    statTotal.textContent = String(summary.total);
    statReported.textContent = String(summary.reported);
    statProgress.textContent = String(summary.in_progress);
    statFixed.textContent = String(summary.fixed);
    heroFixed.textContent = `${summary.fixed} Fixed`;
    if (heroUrgent) heroUrgent.textContent = `${summary.urgent || 0} Urgent Open`;
  }

  function renderLeaks(leaks) {
    const user = API.getSessionUser();
    const isVolunteer = user && user.role === 'volunteer';

    leaksLoading.classList.add('hidden');

    if (leaks.length === 0) {
      leaksList.innerHTML = '';
      leaksList.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    leaksList.classList.remove('hidden');
    currentLeaksCache = leaks;

    leaksList.innerHTML = leaks
      .map((leak) => {
        const canDelete = isVolunteer || (user && leak.reporter_id === user.id);
        const hasConfirmed = user && Array.isArray(leak.confirmations) && leak.confirmations.includes(user.id);
        const hasGps = typeof leak.lat === 'number' && typeof leak.lng === 'number';
        const mapsUrl = leak.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(leak.location)}`;

        return `
          <article class="card ${leak.urgent ? 'card-urgent' : ''}">
            <div class="card-header">
              <div>
                <h3 class="card-title">${escapeHtml(leak.location)}</h3>
                <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.15rem;">
                  Leak #${leak.id} · Reported by ${escapeHtml(leak.reporter_name)} (${escapeHtml(leak.reporter_role)})
                  ${hasGps ? `· 📍 GPS: ${leak.lat.toFixed(4)}, ${leak.lng.toFixed(4)}` : ''}
                </div>
              </div>
              <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; justify-content: flex-end;">
                ${leak.urgent ? '<span class="badge badge-danger">🔥 Urgent Priority</span>' : ''}
                <span class="badge ${statusBadgeClass(leak.status)}">${escapeHtml(leak.status)}</span>
              </div>
            </div>

            <p class="card-body">${escapeHtml(leak.description)}</p>
            ${renderStepper(leak.status)}

            <div class="form-actions" style="margin-top: 0.25rem;">
              <a
                href="${escapeHtml(mapsUrl)}"
                target="_blank"
                rel="noopener"
                class="btn btn-sm btn-secondary"
              >
                🗺️ Navigate (Maps)
              </a>
              <button
                type="button"
                class="btn btn-sm btn-outline track-qr-btn"
                data-leak-id="${leak.id}"
              >
                📱 Plumber Track QR
              </button>
            </div>

            <div class="card-footer">
              <div class="form-actions">
                ${
                  leak.status !== 'Fixed'
                    ? `
                      <button
                        type="button"
                        class="btn btn-sm ${hasConfirmed ? 'btn-secondary' : 'btn-outline'} confirm-leak-btn"
                        data-leak-id="${leak.id}"
                      >
                        ⚠️ ${hasConfirmed ? 'Confirmed' : 'Still Leaking'} (${leak.confirmations_count || 0})
                      </button>
                    `
                    : `<span class="badge badge-teal">Confirmed by ${leak.confirmations_count || 0}</span>`
                }

                ${
                  isVolunteer
                    ? `
                      <button
                        type="button"
                        class="btn btn-sm btn-outline status-btn"
                        data-leak-id="${leak.id}"
                        data-status="Reported"
                        ${leak.status === 'Reported' ? 'disabled' : ''}
                      >
                        Reported
                      </button>
                      <button
                        type="button"
                        class="btn btn-sm btn-secondary status-btn"
                        data-leak-id="${leak.id}"
                        data-status="In Progress"
                        ${leak.status === 'In Progress' ? 'disabled' : ''}
                      >
                        In Progress
                      </button>
                      <button
                        type="button"
                        class="btn btn-sm btn-success status-btn"
                        data-leak-id="${leak.id}"
                        data-status="Fixed"
                        ${leak.status === 'Fixed' ? 'disabled' : ''}
                      >
                        Mark Fixed
                      </button>
                    `
                    : ''
                }
              </div>

              ${
                canDelete
                  ? `<button type="button" class="btn btn-sm btn-danger delete-leak-btn" data-leak-id="${leak.id}">Delete</button>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function fetchLeaks() {
    leaksLoading.classList.remove('hidden');
    leaksErrorBanner.classList.add('hidden');
    leaksList.classList.add('hidden');
    emptyState.classList.add('hidden');

    const user = API.getSessionUser();
    const params = new URLSearchParams();
    const q = searchInput.value.trim();
    const status = statusFilter.value;

    if (q) params.set('q', q);
    if (status !== 'all') params.set('status', status);
    if (mineOnlyCheckbox.checked) {
      if (!user) {
        leaksLoading.classList.add('hidden');
        renderLeaks([]);
        return;
      }
      params.set('reporter_id', String(user.id));
    }

    try {
      const data = await API.apiFetch(`/api/leaks?${params.toString()}`);
      renderSummary(data.summary);
      renderLeaks(data.leaks);
    } catch (err) {
      leaksLoading.classList.add('hidden');
      leaksErrorBanner.textContent = err.message;
      leaksErrorBanner.classList.remove('hidden');
    }
  }

  function updateGpsDisplay() {
    if (attachedGps) {
      gpsStatusText.textContent = `📍 Attached: ${attachedGps.lat.toFixed(5)}, ${attachedGps.lng.toFixed(5)}`;
      gpsStatusText.style.color = 'var(--brand-teal)';
      clearGpsBtn.classList.remove('hidden');
    } else {
      gpsStatusText.textContent = 'Not attached (uses location text)';
      gpsStatusText.style.color = 'var(--text-muted)';
      clearGpsBtn.classList.add('hidden');
    }
  }

  attachGpsBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('GPS is not supported in this browser.', true);
      return;
    }
    attachGpsBtn.disabled = true;
    attachGpsBtn.textContent = 'Locating...';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        attachedGps = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        };
        updateGpsDisplay();
        attachGpsBtn.disabled = false;
        attachGpsBtn.textContent = '📍 Attach My GPS';
        showToast('GPS coordinates attached!');
      },
      (err) => {
        attachGpsBtn.disabled = false;
        attachGpsBtn.textContent = '📍 Attach My GPS';
        showToast(`GPS unavailable (${err.message}). Location text will still work.`, true);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });

  clearGpsBtn.addEventListener('click', () => {
    attachedGps = null;
    updateGpsDisplay();
  });

  function openTrackQrModal(leak) {
    const mapsUrl =
      leak.maps_url ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(leak.location)}`;
    trackQrTitle.textContent = `#${leak.id} — ${leak.location}`;
    trackQrCoords.textContent =
      typeof leak.lat === 'number' && typeof leak.lng === 'number'
        ? `GPS Pin: ${leak.lat.toFixed(5)}, ${leak.lng.toFixed(5)}`
        : 'Map Search by Campus Location Name';
    trackQrMapsLink.href = mapsUrl;
    trackQrCopyBtn.setAttribute('data-map-url', mapsUrl);
    try {
      trackQrSvg.innerHTML = window.AquaQR.toSvg(mapsUrl, 195);
    } catch (err) {
      trackQrSvg.innerHTML = `<span class="field-error">${escapeHtml(err.message)}</span>`;
    }
    trackQrModal.classList.remove('hidden');
  }

  function closeTrackQrModal() {
    trackQrModal.classList.add('hidden');
  }

  closeTrackQrBtn.addEventListener('click', closeTrackQrModal);
  trackQrModal.addEventListener('click', (e) => {
    if (e.target === trackQrModal) closeTrackQrModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !trackQrModal.classList.contains('hidden')) {
      closeTrackQrModal();
    }
  });
  trackQrCopyBtn.addEventListener('click', async () => {
    const url = trackQrCopyBtn.getAttribute('data-map-url') || '';
    try {
      await navigator.clipboard.writeText(url);
      showToast('Google Maps link copied!');
    } catch (_) {
      showToast(url);
    }
  });

  presetsWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    locationInput.value = btn.getAttribute('data-preset') + ' — ';
    locationInput.focus();
    locationInput.classList.remove('is-invalid');
    locationError.textContent = '';
  });

  aiBtn.addEventListener('click', async () => {
    clearFormFeedback();
    const desc = descriptionInput.value.trim();
    const loc = locationInput.value.trim();
    if (desc.length < 5) {
      descriptionInput.classList.add('is-invalid');
      descriptionError.textContent = 'Write at least 5 characters in description to get an AI suggestion.';
      return;
    }

    aiBtn.disabled = true;
    aiBtn.textContent = 'Analyzing...';
    try {
      const data = await API.apiFetch('/api/ai/suggest', {
        method: 'POST',
        body: JSON.stringify({ mode: 'leak', description: desc, location: loc })
      });
      aiBadge.textContent = `✨ ${data.ai_label} (${data.provider})`;
      aiSeverity.textContent = `Severity: ${data.severity.toUpperCase()}`;
      aiSeverity.className = `badge ${severityBadgeClass(data.severity)}`;
      aiCategory.textContent = data.category;
      aiAction.textContent = data.action;
      aiBox.classList.remove('hidden');
      showToast('AI triage suggestion ready!');
    } catch (err) {
      formError.textContent = err.message;
      formError.classList.remove('hidden');
      showToast(err.message, true);
    } finally {
      aiBtn.disabled = false;
      aiBtn.textContent = '✨ Suggest (AI)';
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormFeedback();

    const user = API.getSessionUser();
    if (!user) {
      formError.innerHTML =
        'Please <a href="login.html" style="font-weight:700; text-decoration:underline;">sign in first</a> to submit a campus leak report.';
      formError.classList.remove('hidden');
      showToast('Sign in required to submit leak report.', true);
      return;
    }

    const loc = locationInput.value.trim();
    const desc = descriptionInput.value.trim();
    let hasError = false;

    if (loc.length < 3) {
      locationInput.classList.add('is-invalid');
      locationError.textContent = 'Please specify a location (at least 3 characters).';
      hasError = true;
    }
    if (desc.length < 10) {
      descriptionInput.classList.add('is-invalid');
      descriptionError.textContent = 'Please describe the leak in at least 10 characters.';
      hasError = true;
    }

    if (hasError) {
      formError.textContent = 'Please fix the highlighted fields before submitting your leak report.';
      formError.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    try {
      const data = await API.apiFetch('/api/leaks', {
        method: 'POST',
        body: JSON.stringify({
          reporter_id: user.id,
          location: loc,
          description: desc,
          lat: attachedGps ? attachedGps.lat : null,
          lng: attachedGps ? attachedGps.lng : null
        })
      });
      form.reset();
      attachedGps = null;
      updateGpsDisplay();
      qrPrefillBadge.classList.add('hidden');
      aiBox.classList.add('hidden');
      formSuccess.textContent = `Leak #${data.leak.id} logged for "${data.leak.location}".`;
      formSuccess.classList.remove('hidden');
      showToast('Leak report submitted!');
      await fetchLeaks();
    } catch (err) {
      formError.textContent = err.message;
      formError.classList.remove('hidden');
      showToast(err.message, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Leak Report';
    }
  });

  clearFormBtn.addEventListener('click', () => {
    form.reset();
    attachedGps = null;
    updateGpsDisplay();
    qrPrefillBadge.classList.add('hidden');
    aiBox.classList.add('hidden');
    clearFormFeedback();
  });

  leaksList.addEventListener('click', async (e) => {
    const user = API.getSessionUser();

    const trackBtn = e.target.closest('.track-qr-btn');
    if (trackBtn) {
      const leakId = Number(trackBtn.getAttribute('data-leak-id'));
      const leak = currentLeaksCache.find((l) => l.id === leakId);
      if (leak) openTrackQrModal(leak);
      return;
    }

    const confirmBtn = e.target.closest('.confirm-leak-btn');
    if (confirmBtn) {
      if (!user) {
        showToast('Sign in first to confirm an active leak.', true);
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 650);
        return;
      }
      const leakId = Number(confirmBtn.getAttribute('data-leak-id'));
      confirmBtn.disabled = true;
      try {
        const res = await API.apiFetch(`/api/leaks/${leakId}/confirm`, {
          method: 'POST',
          body: JSON.stringify({ user_id: user.id })
        });
        showToast(res.confirmed ? 'Confirmed leak (+1)!' : 'Confirmation removed.');
        await fetchLeaks();
      } catch (err) {
        confirmBtn.disabled = false;
        showToast(err.message, true);
      }
      return;
    }

    if (!user) return;

    const statusBtn = e.target.closest('.status-btn');
    if (statusBtn) {
      const leakId = Number(statusBtn.getAttribute('data-leak-id'));
      const newStatus = statusBtn.getAttribute('data-status');
      let pw = API.getVolunteerPassword();
      if (!pw) {
        pw = window.prompt('Enter Volunteer Password to update leak status:') || '';
        if (!pw) return;
        API.setVolunteerPassword(pw);
      }

      statusBtn.disabled = true;
      try {
        await API.apiFetch(`/api/leaks/${leakId}/status`, {
          method: 'PATCH',
          headers: {
            'x-volunteer-password': pw,
            'x-user-id': String(user.id)
          },
          body: JSON.stringify({ user_id: user.id, status: newStatus })
        });
        showToast(`Leak #${leakId} marked as ${newStatus}.`);
        await fetchLeaks();
      } catch (err) {
        if (err.status === 401) API.setVolunteerPassword('');
        statusBtn.disabled = false;
        showToast(err.message, true);
      }
      return;
    }

    const deleteBtn = e.target.closest('.delete-leak-btn');
    if (deleteBtn) {
      const leakId = Number(deleteBtn.getAttribute('data-leak-id'));
      let pw = API.getVolunteerPassword();
      if (user.role === 'volunteer' && !pw) {
        pw = window.prompt('Enter Volunteer Password to delete report:') || '';
        if (!pw) return;
        API.setVolunteerPassword(pw);
      }

      deleteBtn.disabled = true;
      try {
        await API.apiFetch(`/api/leaks/${leakId}?user_id=${user.id}`, {
          method: 'DELETE',
          headers: pw ? { 'x-volunteer-password': pw } : {}
        });
        showToast(`Leak #${leakId} removed.`);
        await fetchLeaks();
      } catch (err) {
        deleteBtn.disabled = false;
        showToast(err.message, true);
      }
    }
  });

  function resetFilters() {
    searchInput.value = '';
    statusFilter.value = 'all';
    mineOnlyCheckbox.checked = false;
    fetchLeaks();
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(fetchLeaks, 220);
  });
  statusFilter.addEventListener('change', fetchLeaks);
  mineOnlyCheckbox.addEventListener('change', fetchLeaks);
  resetFiltersBtn.addEventListener('click', resetFilters);
  emptyResetBtn.addEventListener('click', resetFilters);

  async function init() {
    await API.ensureSessionUser();
    window.PortalUI.renderHeaderAuth();
    applyQrPrefillFromUrl();
    renderReporterAndRoleBanner();
    fetchNotices();
    fetchLeaks();
  }

  init();
})();
