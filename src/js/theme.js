// ========================================
// GERENCIAMENTO DE TEMA
// ========================================

(function (global) {
  'use strict';

  var STORAGE_KEY = 'theme';
  var THEME_COLORS = {
    light: '#2f785d',
    dark: '#1a2420'
  };

  function getSavedTheme() {
    try {
      var saved = global.localStorage.getItem(STORAGE_KEY);
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch (e) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      global.localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      // Ignora erro caso localStorage não esteja disponível
    }
  }

  function getSystemTheme() {
    if (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function getCurrentTheme() {
    var attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') {
      return attr;
    }
    return getSavedTheme() || getSystemTheme();
  }

  function updateMetaThemeColor(theme) {
    var metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', THEME_COLORS[theme] || THEME_COLORS.light);
    }
  }

  function applyTheme(theme, options) {
    var normalized = theme === 'dark' ? 'dark' : 'light';
    var persist = options && options.persist === true;
    var announce = options && options.announce === true;
    var themeToggle = document.querySelector('.theme-toggle');
    var themeLabel = document.querySelector('.theme-label');
    var announcer = document.querySelector('.theme-announcer');

    document.documentElement.setAttribute('data-theme', normalized);

    if (themeLabel) {
      themeLabel.textContent = normalized === 'dark' ? 'Escuro' : 'Claro';
    }

    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', normalized === 'dark' ? 'true' : 'false');
      themeToggle.setAttribute(
        'aria-label',
        normalized === 'dark'
          ? 'Tema escuro ativo. Alternar para tema claro'
          : 'Tema claro ativo. Alternar para tema escuro'
      );
    }

    if (announcer && announce) {
      announcer.textContent = normalized === 'dark' ? 'Tema escuro ativado.' : 'Tema claro ativado.';
    }

    updateMetaThemeColor(normalized);

    if (persist) {
      saveTheme(normalized);
    }
  }

  function toggleTheme() {
    var nextTheme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, { persist: true, announce: true });
  }

  function initTheme() {
    var initialTheme = getCurrentTheme();
    applyTheme(initialTheme, { persist: false });

    var themeToggle = document.querySelector('.theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', toggleTheme);
    }

    if (global.matchMedia) {
      var mediaQuery = global.matchMedia('(prefers-color-scheme: dark)');
      var handleChange = function (event) {
        if (!getSavedTheme()) {
          applyTheme(event.matches ? 'dark' : 'light', { persist: false });
        }
      };

      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleChange);
      }
    }

    // Sincroniza mudança de tema entre abas abertas
    global.addEventListener('storage', function (event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        var next = getSavedTheme() || getSystemTheme();
        applyTheme(next, { persist: false });
      }
    });
  }

  global.IndividuacaoTheme = {
    init: initTheme,
    apply: applyTheme,
    toggle: toggleTheme,
    getCurrent: getCurrentTheme
  };
})(window);
