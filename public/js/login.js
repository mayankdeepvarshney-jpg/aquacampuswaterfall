(function () {
  const { escapeHtml, getInitials, showToast, initSharedShell } = window.PortalUI;
  const API = window.PortalAPI;

  const loadingBox = document.getElementById('demo-profiles-loading');
  const profilesGrid = document.getElementById('demo-profiles-grid');
  const form = document.getElementById('custom-login-form');
  const nameInput = document.getElementById('login-name');
  const roleSelect = document.getElementById('login-role');
  const hostelSelect = document.getElementById('login-hostel');
  const pwField = document.getElementById('volunteer-password-field');
  const pwInput = document.getElementById('login-volunteer-password');
  const nameError = document.getElementById('login-name-error');
  const pwError = document.getElementById('login-password-error');
  const errorBanner = document.getElementById('login-error-banner');
  const submitBtn = document.getElementById('login-submit-btn');

  initSharedShell();

  function showError(msg) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
  }

  function clearErrors() {
    errorBanner.classList.add('hidden');
    errorBanner.textContent = '';
    nameInput.classList.remove('is-invalid');
    pwInput.classList.remove('is-invalid');
    nameError.textContent = '';
    pwError.textContent = '';
  }

  roleSelect.addEventListener('change', () => {
    const isVol = roleSelect.value === 'volunteer';
    pwField.classList.toggle('hidden', !isVol);
    if (!isVol) {
      pwInput.value = '';
      pwError.textContent = '';
    }
  });

  async function loadSampleProfiles() {
    try {
      const data = await API.apiFetch('/api/users');
      const activeUser = API.getSessionUser();
      loadingBox.classList.add('hidden');
      profilesGrid.classList.remove('hidden');

      profilesGrid.innerHTML = data.users
        .map((u) => {
          const isActive = activeUser && activeUser.id === u.id;
          const roleLabel = u.role === 'volunteer' ? 'Sustainability Volunteer' : 'Hostel Student';
          return `
            <button
              type="button"
              class="demo-profile-btn"
              data-user-name="${escapeHtml(u.name)}"
              data-user-role="${escapeHtml(u.role)}"
            >
              <div class="demo-profile-left">
                <span class="reporter-chip-avatar">${escapeHtml(getInitials(u.name))}</span>
                <div>
                  <div class="reporter-chip-name">${escapeHtml(u.name)}</div>
                  <div class="reporter-chip-meta">${escapeHtml(roleLabel)}</div>
                </div>
              </div>
              <span class="badge ${isActive ? 'badge-teal' : 'badge-blue'}">
                ${isActive ? 'Active ✓' : u.role === 'volunteer' ? 'Requires PIN →' : 'Sign In →'}
              </span>
            </button>
          `;
        })
        .join('');
    } catch (err) {
      loadingBox.classList.add('hidden');
      showError(err.message);
    }
  }

  profilesGrid.addEventListener('click', async (e) => {
    const btn = e.target.closest('.demo-profile-btn');
    if (!btn) return;
    clearErrors();

    const name = btn.getAttribute('data-user-name');
    const role = btn.getAttribute('data-user-role');

    if (role === 'volunteer') {
      nameInput.value = name;
      roleSelect.value = 'volunteer';
      pwField.classList.remove('hidden');
      pwInput.focus();
      showToast('Enter volunteer password (default: volunteer123) and click Sign In.');
      return;
    }

    try {
      const data = await API.apiFetch('/api/users/login', {
        method: 'POST',
        body: JSON.stringify({ name, role })
      });
      API.setSessionUser(data.user);
      API.setVolunteerPassword('');
      showToast(`Signed in as ${data.user.name}`);
      setTimeout(() => {
        window.location.href = 'learn.html';
      }, 200);
    } catch (err) {
      showError(err.message);
      showToast(err.message, true);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const name = nameInput.value.trim();
    const role = roleSelect.value;
    const hostel = hostelSelect ? hostelSelect.value : 'Hostel A';
    const volunteerPassword = pwInput.value;

    let hasError = false;
    if (name.length < 2) {
      nameInput.classList.add('is-invalid');
      nameError.textContent = 'Enter your name (at least 2 characters).';
      hasError = true;
    }
    if (role === 'volunteer' && !volunteerPassword) {
      pwInput.classList.add('is-invalid');
      pwError.textContent = 'Volunteer password is required.';
      hasError = true;
    }

    if (hasError) {
      showError('Please fix the highlighted fields to sign in.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';
    try {
      const data = await API.apiFetch('/api/users/login', {
        method: 'POST',
        body: JSON.stringify({
          name,
          role,
          hostel,
          volunteer_password: volunteerPassword
        })
      });
      API.setSessionUser(data.user);
      API.setVolunteerPassword(role === 'volunteer' ? volunteerPassword : '');
      showToast(`Welcome, ${data.user.name}!`);
      setTimeout(() => {
        window.location.href = 'learn.html';
      }, 200);
    } catch (err) {
      showError(err.message);
      showToast(err.message, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In →';
    }
  });

  loadSampleProfiles();
})();
