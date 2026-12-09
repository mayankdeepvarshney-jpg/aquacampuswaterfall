/**
 * Backend API Client & Session Storage Helper
 */
(function (global) {
  const SESSION_KEY = 'aquacampus_session_v1';
  const VOLUNTEER_PASS_KEY = 'aquacampus_volunteer_pass_v1';
  const THEME_KEY = 'aquacampus_theme_v1';

  function getSessionUser() {
    try {
      const raw = global.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.id ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function setSessionUser(user) {
    try {
      if (!user) {
        global.localStorage.removeItem(SESSION_KEY);
      } else {
        global.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      }
    } catch (_) {}
  }

  function getVolunteerPassword() {
    try {
      return global.sessionStorage.getItem(VOLUNTEER_PASS_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setVolunteerPassword(pw) {
    try {
      if (!pw) global.sessionStorage.removeItem(VOLUNTEER_PASS_KEY);
      else global.sessionStorage.setItem(VOLUNTEER_PASS_KEY, pw);
    } catch (_) {}
  }

  function logout() {
    setSessionUser(null);
    setVolunteerPassword('');
  }

  function getTheme() {
    try {
      return global.localStorage.getItem(THEME_KEY) || 'light';
    } catch (_) {
      return 'light';
    }
  }

  function setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      global.localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
    return next;
  }

  async function apiFetch(path, options = {}) {
    if (global.location.protocol === 'file:') {
      throw new Error(
        'Backend API requires running the server. Run "npm start" and open http://localhost:3000.'
      );
    }

    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      options.headers || {}
    );

    const res = await fetch(path, {
      ...options,
      headers
    });

    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }

    if (!res.ok) {
      const message = (data && data.error) || `Request failed (${res.status})`;
      const err = new Error(message);
      err.status = res.status;
      err.details = data && data.details;
      throw err;
    }

    return data;
  }

  async function ensureSessionUser() {
    const user = getSessionUser();
    if (!user) return null;

    try {
      const data = await apiFetch('/api/users');
      const exactMatch = (data.users || []).find(
        (u) => u.id === user.id && u.name.toLowerCase() === user.name.toLowerCase() && u.role === user.role
      );
      if (exactMatch) {
        setSessionUser(exactMatch);
        return exactMatch;
      }

      // Server restarted (in-memory store reset): re-register student or volunteer if password cached
      if (user.role === 'student') {
        const res = await apiFetch('/api/users/login', {
          method: 'POST',
          body: JSON.stringify({
            name: user.name,
            role: 'student',
            hostel: user.hostel || 'Hostel A'
          })
        });
        setSessionUser(res.user);
        return res.user;
      }

      const pw = getVolunteerPassword();
      if (user.role === 'volunteer' && pw) {
        const res = await apiFetch('/api/users/login', {
          method: 'POST',
          body: JSON.stringify({
            name: user.name,
            role: 'volunteer',
            hostel: user.hostel || 'Hostel A',
            volunteer_password: pw
          })
        });
        setSessionUser(res.user);
        return res.user;
      }

      // Volunteer without cached password after server restart: clear stale session
      logout();
      return null;
    } catch (_) {
      return user;
    }
  }

  global.PortalAPI = {
    getSessionUser,
    setSessionUser,
    getVolunteerPassword,
    setVolunteerPassword,
    logout,
    ensureSessionUser,
    getTheme,
    setTheme,
    apiFetch
  };
})(window);
