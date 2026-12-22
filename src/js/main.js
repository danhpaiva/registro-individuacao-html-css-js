// ========================================
// INICIALIZAÇÃO DA APLICAÇÃO
// ========================================

(function () {
  'use strict';

  function bootstrap() {
    if (window.IndividuacaoTheme && typeof window.IndividuacaoTheme.init === 'function') {
      window.IndividuacaoTheme.init();
    }
    if (window.IndividuacaoApp && typeof window.IndividuacaoApp.init === 'function') {
      window.IndividuacaoApp.init();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
