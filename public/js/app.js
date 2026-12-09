/**
 * Shared UI Helpers: Sticky Navbar, Dark Mode Toggle, User Auth Pill, Toasts
 */
(function (global) {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return 'AC';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function showToast(message, isError) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast' + (isError ? ' toast-error' : '');
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function renderThemeButton() {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn || !global.PortalAPI) return;
    const theme = global.PortalAPI.getTheme();
    global.PortalAPI.setTheme(theme);
    btn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
  }

  function renderHeaderAuth() {
    const slot = document.getElementById('header-auth-slot');
    if (!slot || !global.PortalAPI) return;
    const user = global.PortalAPI.getSessionUser();

    if (!user) {
      slot.innerHTML = `<a href="login.html" class="header-auth-btn">Sign In</a>`;
      return;
    }

    slot.innerHTML = `
      <div class="user-pill">
        <span class="user-avatar">${escapeHtml(getInitials(user.name))}</span>
        <span class="user-pill-meta">
          <span class="user-pill-name">${escapeHtml(user.name)}</span>
          <span class="user-pill-role">${escapeHtml(user.role)}</span>
        </span>
      </div>
      <a href="login.html" class="header-auth-btn" title="Switch Account">Switch</a>
      <button id="header-logout-btn" type="button" class="header-auth-btn">Logout</button>
    `;

    const logoutBtn = document.getElementById('header-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        global.PortalAPI.logout();
        global.location.href = 'login.html';
      });
    }
  }

  function initSharedShell() {
    const navToggle = document.getElementById('nav-toggle');
    const navPanel = document.getElementById('nav-panel');
    if (navToggle && navPanel) {
      navToggle.addEventListener('click', () => {
        const isOpen = navPanel.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
      });
    }

    renderThemeButton();
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn && global.PortalAPI) {
      themeBtn.addEventListener('click', () => {
        const current = global.PortalAPI.getTheme();
        const next = global.PortalAPI.setTheme(current === 'dark' ? 'light' : 'dark');
        themeBtn.textContent = next === 'dark' ? '☀️ Light' : '🌙 Dark';
        themeBtn.setAttribute('aria-pressed', String(next === 'dark'));
      });
    }

    renderHeaderAuth();
  }

  global.PortalUI = {
    escapeHtml,
    getInitials,
    showToast,
    renderHeaderAuth,
    initSharedShell
  };
})(window);
