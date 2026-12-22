// ========================================
// EXPORTAÇÃO (.JSON / .MD) E IMPORTAÇÃO VALIDADA
// ========================================

(function (global) {
  'use strict';

  function getStorage() {
    return global.IndividuacaoStorage;
  }

  function buildJsonBackup() {
    var storage = getStorage();
    var store = storage.loadStore();
    return JSON.stringify(
      {
        schema: storage.SCHEMA_NAME,
        version: storage.SCHEMA_VERSION,
        updatedAt: store.updatedAt || new Date().toISOString(),
        exportedAt: new Date().toISOString(),
        entries: store.entries
      },
      null,
      2
    );
  }

  function formatDateHeading(dateStr) {
    var parts = dateStr.split('-');
    if (parts.length !== 3) {
      return dateStr;
    }
    var dt = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
      }).format(dt);
    } catch (e) {
      return dateStr;
    }
  }

  function buildMarkdownExport() {
    var storage = getStorage();
    var entries = storage.getAllEntries();
    var lines = [];

    lines.push('---');
    lines.push('title: Registro de Individuação');
    lines.push('exported: ' + new Date().toISOString());
    lines.push('entries: ' + entries.length);
    lines.push('---');
    lines.push('');
    lines.push('# Registro de Individuação');
    lines.push('');

    if (entries.length === 0) {
      lines.push('_Nenhum registro salvo até o momento._');
      lines.push('');
      return lines.join('\n');
    }

    for (var i = 0; i < entries.length; i += 1) {
      var entry = entries[i];
      lines.push('## ' + entry.date + ' — ' + formatDateHeading(entry.date));
      lines.push('');

      if (entry.state && storage.STATE_LABELS[entry.state]) {
        lines.push('- **Estado:** ' + storage.STATE_LABELS[entry.state]);
      }
      if (entry.focus && entry.focus.trim()) {
        lines.push('- **O que realmente importa hoje:** ' + entry.focus.trim());
      }
      if (
        (entry.state && storage.STATE_LABELS[entry.state]) ||
        (entry.focus && entry.focus.trim())
      ) {
        lines.push('');
      }

      if (entry.promptText && entry.promptText.trim()) {
        lines.push('### ' + entry.promptText.trim());
        lines.push('');
      }

      if (entry.reflection && entry.reflection.trim()) {
        lines.push(entry.reflection.trim());
        lines.push('');
      }

      if (entry.nightly && entry.nightly.trim()) {
        lines.push('### O que foi real e o que foi só ruído');
        lines.push('');
        lines.push(entry.nightly.trim());
        lines.push('');
      }

      if (storage.hasDecisionContent(entry)) {
        lines.push('### Decisão ou atrito');
        lines.push('');
        if (entry.decision.category && storage.DECISION_CATEGORY_LABELS[entry.decision.category]) {
          lines.push('- **Categoria:** ' + storage.DECISION_CATEGORY_LABELS[entry.decision.category]);
        }
        if (entry.decision.choice && entry.decision.choice.trim()) {
          lines.push('- **Escolha feita:** ' + entry.decision.choice.trim());
        }
        if (entry.decision.reason && entry.decision.reason.trim()) {
          lines.push('- **Motivo real:** ' + entry.decision.reason.trim());
        }
        lines.push('');
      }

      if (i < entries.length - 1) {
        lines.push('---');
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  function parseAndValidateBackup(jsonText) {
    var storage = getStorage();
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      return { ok: false, error: 'O arquivo selecionado está vazio.' };
    }

    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, error: 'JSON inválido ou corrompido. Nenhum dado foi alterado.' };
    }

    var result = storage.validateStoreObject(parsed);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    return {
      ok: true,
      store: result.store,
      entryCount: Object.keys(result.store.entries).length,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : result.store.updatedAt
    };
  }

  function triggerDownload(filename, content, mimeType) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return false;
    }
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.setAttribute('hidden', '');
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    return true;
  }

  function downloadJson() {
    var today = getStorage().getTodayString();
    return triggerDownload(
      'registro-individuacao-' + today + '.json',
      buildJsonBackup(),
      'application/json;charset=utf-8'
    );
  }

  function downloadMarkdown() {
    var today = getStorage().getTodayString();
    return triggerDownload(
      'registro-individuacao-' + today + '.md',
      buildMarkdownExport(),
      'text/markdown;charset=utf-8'
    );
  }

  global.IndividuacaoExport = {
    buildJsonBackup: buildJsonBackup,
    buildMarkdownExport: buildMarkdownExport,
    parseAndValidateBackup: parseAndValidateBackup,
    downloadJson: downloadJson,
    downloadMarkdown: downloadMarkdown
  };
})(window);
