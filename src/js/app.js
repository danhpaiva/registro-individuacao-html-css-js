// ========================================
// INTERFACE REATIVA DO DIÁRIO (DOM APIs SEGURAS)
// ========================================

(function (global) {
  'use strict';

  var AUTOSAVE_DELAY_MS = 250;

  var dom = {};
  var state = {
    activeTab: 'hoje',
    currentDate: '',
    currentState: '',
    currentPrompt: null,
    dirty: false,
    saveTimer: null,
    confirmDeleteDay: false,
    confirmClearAll: false,
    pendingImport: null,
    initialized: false
  };

  function getPrompts() {
    return global.IndividuacaoPrompts;
  }

  function getStorage() {
    return global.IndividuacaoStorage;
  }

  function getExport() {
    return global.IndividuacaoExport;
  }

  function clearChildren(el) {
    if (!el) {
      return;
    }
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function formatDatePtBr(dateStr) {
    if (!getStorage().isValidDateString(dateStr)) {
      return dateStr;
    }
    var parts = dateStr.split('-');
    var dt = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
    try {
      var text = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
      }).format(dt);
      return text.charAt(0).toUpperCase() + text.slice(1);
    } catch (e) {
      return dateStr;
    }
  }

  function formatMonthPtBr(yearMonth) {
    var parts = String(yearMonth || '').split('-');
    if (parts.length !== 2) {
      return yearMonth;
    }
    var dt = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1));
    try {
      var text = new Intl.DateTimeFormat('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
      }).format(dt);
      return text.charAt(0).toUpperCase() + text.slice(1);
    } catch (e) {
      return yearMonth;
    }
  }

  function formatTimeHHMM(isoString) {
    var dt = isoString ? new Date(isoString) : new Date();
    if (isNaN(dt.getTime())) {
      dt = new Date();
    }
    return String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
  }

  function formatShortTimestamp(isoString) {
    if (!isoString) {
      return '';
    }
    var dt = new Date(isoString);
    if (isNaN(dt.getTime())) {
      return '';
    }
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(dt);
    } catch (e) {
      return isoString;
    }
  }

  function queryElements() {
    dom.tabHoje = document.getElementById('tab-hoje');
    dom.tabHistorico = document.getElementById('tab-historico');
    dom.panelHoje = document.getElementById('panel-hoje');
    dom.panelHistorico = document.getElementById('panel-historico');

    dom.btnPrevDay = document.getElementById('btn-prev-day');
    dom.btnNextDay = document.getElementById('btn-next-day');
    dom.btnGoToday = document.getElementById('btn-go-today');
    dom.entryDate = document.getElementById('entry-date');
    dom.dateReadable = document.getElementById('date-readable');
    dom.saveStatus = document.getElementById('save-status');

    dom.statePills = Array.prototype.slice.call(document.querySelectorAll('.state-pill'));
    dom.fieldFocus = document.getElementById('field-focus');
    dom.promptCategory = document.getElementById('prompt-category');
    dom.promptQuestion = document.getElementById('prompt-question');
    dom.promptHintDetails = document.getElementById('prompt-hint-details');
    dom.promptHintText = document.getElementById('prompt-hint-text');
    dom.btnNextPrompt = document.getElementById('btn-next-prompt');
    dom.fieldReflection = document.getElementById('field-reflection');
    dom.fieldNightly = document.getElementById('field-nightly');

    dom.decisionDetails = document.getElementById('decision-details');
    dom.decisionIndicator = document.getElementById('decision-indicator');
    dom.decisionToggleMark = document.querySelector('.decision-toggle-mark');
    dom.fieldDecisionCategory = document.getElementById('field-decision-category');
    dom.fieldDecisionChoice = document.getElementById('field-decision-choice');
    dom.fieldDecisionReason = document.getElementById('field-decision-reason');

    dom.btnDeleteDay = document.getElementById('btn-delete-day');
    dom.btnCancelDeleteDay = document.getElementById('btn-cancel-delete-day');
    dom.deleteDayHint = document.getElementById('delete-day-hint');

    dom.historySummary = document.getElementById('history-summary');
    dom.onThisDayCard = document.getElementById('on-this-day-card');
    dom.otdList = document.getElementById('otd-list');
    dom.historySearch = document.getElementById('history-search');
    dom.filterMonth = document.getElementById('filter-month');
    dom.filterState = document.getElementById('filter-state');
    dom.filterDecisions = document.getElementById('filter-decisions');
    dom.btnClearFilters = document.getElementById('btn-clear-filters');
    dom.entriesList = document.getElementById('entries-list');

    dom.btnExportJson = document.getElementById('btn-export-json');
    dom.btnImportJson = document.getElementById('btn-import-json');
    dom.inputImportFile = document.getElementById('input-import-file');
    dom.btnExportMd = document.getElementById('btn-export-md');
    dom.btnPrint = document.getElementById('btn-print');
    dom.backupStatus = document.getElementById('backup-status');

    dom.importConfirmPanel = document.getElementById('import-confirm-panel');
    dom.importSummary = document.getElementById('import-summary');
    dom.btnConfirmImport = document.getElementById('btn-confirm-import');
    dom.btnCancelImport = document.getElementById('btn-cancel-import');

    dom.btnClearAll = document.getElementById('btn-clear-all');
    dom.btnCancelClearAll = document.getElementById('btn-cancel-clear-all');
  }

  function setSaveStatus(message, isWarning) {
    if (!dom.saveStatus) {
      return;
    }
    dom.saveStatus.textContent = message;
    dom.saveStatus.classList.toggle('is-warning', Boolean(isWarning));
  }

  function setBackupStatus(message, type) {
    if (!dom.backupStatus) {
      return;
    }
    dom.backupStatus.textContent = message;
    dom.backupStatus.classList.remove('is-error', 'is-success');
    if (type === 'error') {
      dom.backupStatus.classList.add('is-error');
    } else if (type === 'success') {
      dom.backupStatus.classList.add('is-success');
    }
  }

  function renderPrompt(promptObj) {
    var prompts = getPrompts();
    var resolved = promptObj || prompts.getForDate(state.currentDate);
    state.currentPrompt = resolved;

    if (dom.promptCategory) {
      dom.promptCategory.textContent = prompts.getCategoryLabel(resolved.category);
    }
    if (dom.promptQuestion) {
      dom.promptQuestion.textContent = resolved.text;
    }
    if (dom.promptHintText) {
      dom.promptHintText.textContent = resolved.hint || 'Escreva livremente, mesmo que seja só uma linha.';
    }
    if (dom.promptHintDetails) {
      dom.promptHintDetails.open = false;
    }
  }

  function updateStatePills() {
    for (var i = 0; i < dom.statePills.length; i += 1) {
      var pill = dom.statePills[i];
      var isSelected = pill.getAttribute('data-state') === state.currentState;
      pill.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    }
  }

  function updateDecisionIndicator() {
    var hasDecision = Boolean(
      dom.fieldDecisionCategory.value ||
      dom.fieldDecisionChoice.value.trim() ||
      dom.fieldDecisionReason.value.trim()
    );
    if (dom.decisionIndicator) {
      dom.decisionIndicator.hidden = !hasDecision;
    }
    if (dom.decisionToggleMark && dom.decisionDetails) {
      dom.decisionToggleMark.textContent = dom.decisionDetails.open ? '−' : '+';
    }
  }

  function resetDeleteDayConfirmation() {
    state.confirmDeleteDay = false;
    if (dom.btnDeleteDay) {
      dom.btnDeleteDay.classList.remove('is-confirming');
      dom.btnDeleteDay.textContent = 'Apagar registro deste dia';
    }
    if (dom.btnCancelDeleteDay) {
      dom.btnCancelDeleteDay.hidden = true;
    }
    if (dom.deleteDayHint) {
      dom.deleteDayHint.hidden = true;
    }
  }

  function resetClearAllConfirmation() {
    state.confirmClearAll = false;
    if (dom.btnClearAll) {
      dom.btnClearAll.classList.remove('is-confirming');
      dom.btnClearAll.textContent = 'Limpar tudo';
    }
    if (dom.btnCancelClearAll) {
      dom.btnCancelClearAll.hidden = true;
    }
  }

  function updateDeleteDayAvailability() {
    var existing = getStorage().getEntry(state.currentDate);
    if (dom.btnDeleteDay) {
      dom.btnDeleteDay.disabled = !existing;
      if (!existing && state.confirmDeleteDay) {
        resetDeleteDayConfirmation();
      }
    }
  }

  function collectFormEntry() {
    var promptObj = state.currentPrompt || getPrompts().getForDate(state.currentDate);
    return {
      date: state.currentDate,
      state: state.currentState,
      focus: dom.fieldFocus.value,
      promptId: promptObj.id,
      promptCategory: promptObj.category,
      promptText: promptObj.text,
      reflection: dom.fieldReflection.value,
      nightly: dom.fieldNightly.value,
      decision: {
        category: dom.fieldDecisionCategory.value,
        choice: dom.fieldDecisionChoice.value,
        reason: dom.fieldDecisionReason.value
      }
    };
  }

  function flushSave() {
    if (state.saveTimer !== null) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    if (!state.dirty) {
      return;
    }
    state.dirty = false;
    var entry = collectFormEntry();
    var result = getStorage().saveEntry(entry);

    if (!result.ok) {
      setSaveStatus('Não foi possível salvar: ' + result.error, true);
      return;
    }

    if (!result.persistent) {
      setSaveStatus('Armazenamento temporário (memória). Exporte .json para não perder.', true);
    } else if (result.deleted) {
      setSaveStatus('Registro vazio removido deste dia.', false);
    } else if (result.savedAt) {
      setSaveStatus('Salvo neste navegador · ' + formatTimeHHMM(result.savedAt) + '.', false);
    } else {
      setSaveStatus('Nenhuma alteração salva para este dia.', false);
    }

    updateDecisionIndicator();
    updateDeleteDayAvailability();
  }

  function scheduleSave() {
    state.dirty = true;
    setSaveStatus('Salvando...', false);
    if (state.saveTimer !== null) {
      clearTimeout(state.saveTimer);
    }
    state.saveTimer = setTimeout(flushSave, AUTOSAVE_DELAY_MS);
  }

  function updateDateControls() {
    var today = getStorage().getTodayString();
    if (dom.entryDate) {
      dom.entryDate.value = state.currentDate;
    }
    if (dom.dateReadable) {
      var label = formatDatePtBr(state.currentDate);
      dom.dateReadable.textContent = state.currentDate === today ? label + ' · Hoje' : label;
    }
    if (dom.btnGoToday) {
      dom.btnGoToday.disabled = state.currentDate === today;
    }
  }

  function loadDate(dateStr) {
    var storage = getStorage();
    var prompts = getPrompts();
    var targetDate = storage.isValidDateString(dateStr) ? dateStr : storage.getTodayString();

    state.currentDate = targetDate;
    state.dirty = false;
    if (state.saveTimer !== null) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }

    resetDeleteDayConfirmation();
    updateDateControls();

    var entry = storage.getEntry(targetDate);
    if (entry) {
      state.currentState = entry.state || '';
      dom.fieldFocus.value = entry.focus || '';
      dom.fieldReflection.value = entry.reflection || '';
      dom.fieldNightly.value = entry.nightly || '';
      dom.fieldDecisionCategory.value = entry.decision.category || '';
      dom.fieldDecisionChoice.value = entry.decision.choice || '';
      dom.fieldDecisionReason.value = entry.decision.reason || '';

      var matchedPrompt = entry.promptId ? prompts.getById(entry.promptId) : null;
      if (matchedPrompt) {
        renderPrompt(matchedPrompt);
      } else if (entry.promptText) {
        renderPrompt({
          id: entry.promptId || '',
          category: entry.promptCategory || 'persona',
          text: entry.promptText,
          hint: 'Pergunta registrada neste dia.'
        });
      } else {
        renderPrompt(prompts.getForDate(targetDate));
      }

      dom.decisionDetails.open = storage.hasDecisionContent(entry);
      if (!storage.isPersistent()) {
        setSaveStatus('Armazenamento temporário (memória). Exporte .json para não perder.', true);
      } else {
        setSaveStatus('Salvo neste navegador · ' + formatTimeHHMM(entry.updatedAt) + '.', false);
      }
    } else {
      state.currentState = '';
      dom.fieldFocus.value = '';
      dom.fieldReflection.value = '';
      dom.fieldNightly.value = '';
      dom.fieldDecisionCategory.value = '';
      dom.fieldDecisionChoice.value = '';
      dom.fieldDecisionReason.value = '';
      dom.decisionDetails.open = false;
      renderPrompt(prompts.getForDate(targetDate));

      if (!storage.isPersistent()) {
        setSaveStatus('Armazenamento temporário (memória). Exporte .json para não perder.', true);
      } else {
        setSaveStatus('Nenhum registro salvo para este dia.', false);
      }
    }

    updateStatePills();
    updateDecisionIndicator();
    updateDeleteDayAvailability();
  }

  function switchTab(tabName) {
    if (tabName !== 'hoje' && tabName !== 'historico') {
      return;
    }
    if (state.activeTab === 'hoje' && tabName !== 'hoje') {
      flushSave();
    }

    state.activeTab = tabName;
    var isHoje = tabName === 'hoje';

    dom.tabHoje.setAttribute('aria-selected', isHoje ? 'true' : 'false');
    dom.tabHoje.setAttribute('tabindex', isHoje ? '0' : '-1');
    dom.tabHistorico.setAttribute('aria-selected', !isHoje ? 'true' : 'false');
    dom.tabHistorico.setAttribute('tabindex', !isHoje ? '0' : '-1');

    dom.panelHoje.hidden = !isHoje;
    dom.panelHistorico.hidden = isHoje;

    if (!isHoje) {
      renderHistoryView();
    } else {
      updateDeleteDayAvailability();
    }
  }

  function openEntryFromHistory(dateStr) {
    loadDate(dateStr);
    switchTab('hoje');
    if (dom.entryDate && typeof dom.entryDate.focus === 'function') {
      dom.entryDate.focus();
    }
  }

  function createEntryCard(entry) {
    var storage = getStorage();
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'entry-card';
    card.setAttribute('data-date', entry.date);

    var top = document.createElement('div');
    top.className = 'entry-card-top';

    var dateEl = document.createElement('span');
    dateEl.className = 'entry-card-date';
    dateEl.textContent = formatDatePtBr(entry.date);
    top.appendChild(dateEl);

    var badges = document.createElement('span');
    badges.className = 'entry-badges';

    if (entry.state && storage.STATE_LABELS[entry.state]) {
      var stateChip = document.createElement('span');
      stateChip.className = 'chip';
      stateChip.textContent = storage.STATE_LABELS[entry.state];
      badges.appendChild(stateChip);
    }

    if (storage.hasDecisionContent(entry)) {
      var decChip = document.createElement('span');
      decChip.className = 'chip chip--accent';
      var catLabel = storage.DECISION_CATEGORY_LABELS[entry.decision.category];
      decChip.textContent = catLabel ? 'Decisão · ' + catLabel : 'Decisão / atrito';
      badges.appendChild(decChip);
    }

    if (badges.childNodes.length > 0) {
      top.appendChild(badges);
    }
    card.appendChild(top);

    if (entry.focus && entry.focus.trim()) {
      var focusEl = document.createElement('p');
      focusEl.className = 'entry-card-focus';
      focusEl.textContent = entry.focus.trim();
      card.appendChild(focusEl);
    }

    var excerptText = (entry.reflection && entry.reflection.trim()) || (entry.nightly && entry.nightly.trim()) || '';
    if (excerptText) {
      var excerptEl = document.createElement('p');
      excerptEl.className = 'entry-card-excerpt';
      excerptEl.textContent = excerptText;
      card.appendChild(excerptEl);
    } else if (!entry.focus.trim() && entry.promptText) {
      var promptFallback = document.createElement('p');
      promptFallback.className = 'entry-card-excerpt';
      promptFallback.textContent = entry.promptText;
      card.appendChild(promptFallback);
    }

    if (storage.hasDecisionContent(entry) && entry.decision.choice.trim()) {
      var decLine = document.createElement('p');
      decLine.className = 'entry-card-decision';
      decLine.textContent = entry.decision.choice.trim();
      card.appendChild(decLine);
    }

    card.addEventListener('click', function () {
      openEntryFromHistory(entry.date);
    });

    return card;
  }

  function renderMonthOptions() {
    var previous = dom.filterMonth.value;
    var months = getStorage().getAvailableMonths();
    clearChildren(dom.filterMonth);

    var defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Todos os meses';
    dom.filterMonth.appendChild(defaultOption);

    for (var i = 0; i < months.length; i += 1) {
      var opt = document.createElement('option');
      opt.value = months[i];
      opt.textContent = formatMonthPtBr(months[i]);
      dom.filterMonth.appendChild(opt);
    }

    if (previous && months.indexOf(previous) !== -1) {
      dom.filterMonth.value = previous;
    } else {
      dom.filterMonth.value = '';
    }
  }

  function renderOnThisDay() {
    var matches = getStorage().getOnThisDay(getStorage().getTodayString());
    clearChildren(dom.otdList);

    if (matches.length === 0) {
      dom.onThisDayCard.hidden = true;
      return;
    }

    dom.onThisDayCard.hidden = false;
    for (var i = 0; i < matches.length; i += 1) {
      dom.otdList.appendChild(createEntryCard(matches[i]));
    }
  }

  function hasActiveFilters() {
    return Boolean(
      dom.historySearch.value.trim() ||
      dom.filterMonth.value ||
      dom.filterState.value ||
      dom.filterDecisions.checked
    );
  }

  function renderHistoryList() {
    var storage = getStorage();
    var filtered = storage.filterEntries({
      query: dom.historySearch.value,
      month: dom.filterMonth.value,
      state: dom.filterState.value,
      onlyDecisions: dom.filterDecisions.checked
    });

    dom.btnClearFilters.hidden = !hasActiveFilters();
    clearChildren(dom.entriesList);

    if (filtered.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';

      var title = document.createElement('p');
      title.className = 'empty-state-title';
      title.textContent = hasActiveFilters()
        ? 'Nenhum registro corresponde aos filtros.'
        : 'Seu caderno ainda está em branco.';

      var desc = document.createElement('p');
      desc.textContent = hasActiveFilters()
        ? 'Tente remover algum filtro ou buscar por outra palavra.'
        : 'Quando você escrever na aba Hoje, seus dias aparecerão aqui.';

      empty.appendChild(title);
      empty.appendChild(desc);
      dom.entriesList.appendChild(empty);
      return;
    }

    for (var i = 0; i < filtered.length; i += 1) {
      dom.entriesList.appendChild(createEntryCard(filtered[i]));
    }
  }

  function renderHistoryView() {
    var stats = getStorage().getStats();
    if (stats.total === 0) {
      dom.historySummary.textContent = 'Nenhum registro salvo ainda.';
    } else {
      var regLabel = stats.total === 1 ? '1 registro salvo' : stats.total + ' registros salvos';
      var decLabel = stats.decisions === 1 ? '1 com decisão ou atrito' : stats.decisions + ' com decisão ou atrito';
      dom.historySummary.textContent = regLabel + ' · ' + decLabel + '.';
    }

    dom.btnClearAll.disabled = stats.total === 0;
    if (stats.total === 0 && state.confirmClearAll) {
      resetClearAllConfirmation();
    }

    renderOnThisDay();
    renderMonthOptions();
    renderHistoryList();
  }

  function hideImportPanel() {
    state.pendingImport = null;
    if (dom.importConfirmPanel) {
      dom.importConfirmPanel.hidden = true;
    }
    if (dom.inputImportFile) {
      dom.inputImportFile.value = '';
    }
  }

  function showImportPanel(parsed) {
    state.pendingImport = parsed;
    var countText = parsed.entryCount === 1 ? '1 registro' : parsed.entryCount + ' registros';
    var dateText = formatShortTimestamp(parsed.exportedAt);
    var summary = 'Backup válido: ' + countText + ' encontrados';
    if (dateText) {
      summary += ' (gerado em ' + dateText + ')';
    }
    summary += '.';
    dom.importSummary.textContent = summary;

    var mergeRadio = dom.importConfirmPanel.querySelector('input[name="import-mode"][value="merge"]');
    if (mergeRadio) {
      mergeRadio.checked = true;
    }
    dom.importConfirmPanel.hidden = false;
    setBackupStatus('Revise as opções abaixo e confirme para concluir a importação.', '');
  }

  function bindEvents() {
    // Navegação por abas (clique + teclado)
    dom.tabHoje.addEventListener('click', function () {
      switchTab('hoje');
    });
    dom.tabHistorico.addEventListener('click', function () {
      switchTab('historico');
    });

    var tabButtons = [dom.tabHoje, dom.tabHistorico];
    for (var t = 0; t < tabButtons.length; t += 1) {
      tabButtons[t].addEventListener('keydown', function (event) {
        var idx = tabButtons.indexOf(event.currentTarget);
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          var nextIdx = (idx + 1) % tabButtons.length;
          switchTab(nextIdx === 0 ? 'hoje' : 'historico');
          tabButtons[nextIdx].focus();
        } else if (event.key === 'Home') {
          event.preventDefault();
          switchTab('hoje');
          dom.tabHoje.focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          switchTab('historico');
          dom.tabHistorico.focus();
        }
      });
    }

    // Controles de data
    dom.btnPrevDay.addEventListener('click', function () {
      flushSave();
      loadDate(getStorage().shiftDate(state.currentDate, -1));
    });
    dom.btnNextDay.addEventListener('click', function () {
      flushSave();
      loadDate(getStorage().shiftDate(state.currentDate, 1));
    });
    dom.btnGoToday.addEventListener('click', function () {
      flushSave();
      loadDate(getStorage().getTodayString());
    });
    dom.entryDate.addEventListener('change', function () {
      if (getStorage().isValidDateString(dom.entryDate.value)) {
        flushSave();
        loadDate(dom.entryDate.value);
      } else {
        dom.entryDate.value = state.currentDate;
      }
    });

    // Check-in de estado (1 clique, toggle)
    for (var s = 0; s < dom.statePills.length; s += 1) {
      dom.statePills[s].addEventListener('click', function (event) {
        var value = event.currentTarget.getAttribute('data-state');
        state.currentState = state.currentState === value ? '' : value;
        updateStatePills();
        scheduleSave();
      });
    }

    // Trocar pergunta de ancoragem
    dom.btnNextPrompt.addEventListener('click', function () {
      var currentId = state.currentPrompt ? state.currentPrompt.id : '';
      var nextPrompt = getPrompts().getNext(currentId);
      renderPrompt(nextPrompt);
      if (getStorage().hasEntryContent(collectFormEntry())) {
        scheduleSave();
      }
    });

    // Campos de texto com debounce + flush em blur
    var textInputs = [
      dom.fieldFocus,
      dom.fieldReflection,
      dom.fieldNightly,
      dom.fieldDecisionChoice,
      dom.fieldDecisionReason
    ];
    for (var f = 0; f < textInputs.length; f += 1) {
      textInputs[f].addEventListener('input', function () {
        updateDecisionIndicator();
        scheduleSave();
      });
      textInputs[f].addEventListener('blur', flushSave);
    }

    dom.fieldDecisionCategory.addEventListener('change', function () {
      updateDecisionIndicator();
      scheduleSave();
    });

    dom.decisionDetails.addEventListener('toggle', updateDecisionIndicator);

    // Apagar dia com confirmação em 2 etapas
    dom.btnDeleteDay.addEventListener('click', function () {
      if (dom.btnDeleteDay.disabled) {
        return;
      }
      if (!state.confirmDeleteDay) {
        state.confirmDeleteDay = true;
        dom.btnDeleteDay.classList.add('is-confirming');
        dom.btnDeleteDay.textContent = 'Confirmar exclusão';
        dom.btnCancelDeleteDay.hidden = false;
        dom.deleteDayHint.hidden = false;
        return;
      }
      state.dirty = false;
      if (state.saveTimer !== null) {
        clearTimeout(state.saveTimer);
        state.saveTimer = null;
      }
      getStorage().deleteEntry(state.currentDate);
      resetDeleteDayConfirmation();
      loadDate(state.currentDate);
      setSaveStatus('Registro deste dia apagado.', false);
    });

    dom.btnCancelDeleteDay.addEventListener('click', resetDeleteDayConfirmation);

    // Busca e filtros
    dom.historySearch.addEventListener('input', renderHistoryList);
    dom.filterMonth.addEventListener('change', renderHistoryList);
    dom.filterState.addEventListener('change', renderHistoryList);
    dom.filterDecisions.addEventListener('change', renderHistoryList);
    dom.btnClearFilters.addEventListener('click', function () {
      dom.historySearch.value = '';
      dom.filterMonth.value = '';
      dom.filterState.value = '';
      dom.filterDecisions.checked = false;
      renderHistoryList();
    });

    // Exportar / Importar / Imprimir
    dom.btnExportJson.addEventListener('click', function () {
      flushSave();
      var ok = getExport().downloadJson();
      if (ok) {
        setBackupStatus('Backup .json gerado para download.', 'success');
      } else {
        setBackupStatus('Não foi possível iniciar o download do backup.', 'error');
      }
    });

    dom.btnExportMd.addEventListener('click', function () {
      flushSave();
      var ok = getExport().downloadMarkdown();
      if (ok) {
        setBackupStatus('Arquivo Markdown (.md) gerado para download.', 'success');
      } else {
        setBackupStatus('Não foi possível iniciar o download do Markdown.', 'error');
      }
    });

    dom.btnPrint.addEventListener('click', function () {
      flushSave();
      if (typeof global.print === 'function') {
        global.print();
      }
    });

    dom.btnImportJson.addEventListener('click', function () {
      dom.inputImportFile.click();
    });

    dom.inputImportFile.addEventListener('change', function () {
      var file = dom.inputImportFile.files && dom.inputImportFile.files[0];
      if (!file) {
        return;
      }
      if (typeof FileReader === 'undefined') {
        setBackupStatus('Leitura de arquivos não suportada neste navegador.', 'error');
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var result = getExport().parseAndValidateBackup(String(reader.result || ''));
        if (!result.ok) {
          hideImportPanel();
          setBackupStatus('Falha ao importar: ' + result.error, 'error');
          return;
        }
        showImportPanel(result);
      };
      reader.onerror = function () {
        hideImportPanel();
        setBackupStatus('Não foi possível ler o arquivo selecionado.', 'error');
      };
      reader.readAsText(file, 'utf-8');
    });

    dom.btnConfirmImport.addEventListener('click', function () {
      if (!state.pendingImport) {
        return;
      }
      var modeRadio = dom.importConfirmPanel.querySelector('input[name="import-mode"]:checked');
      var mode = modeRadio ? modeRadio.value : 'merge';
      var storage = getStorage();
      var res;

      if (mode === 'replace') {
        res = storage.replaceStore(state.pendingImport.store);
      } else {
        res = storage.mergeStore(state.pendingImport.store);
      }

      if (!res.ok) {
        setBackupStatus('Erro ao aplicar backup: ' + res.error, 'error');
        return;
      }

      hideImportPanel();
      if (mode === 'replace') {
        setBackupStatus('Importação concluída: ' + res.count + ' registro(s) carregado(s).', 'success');
      } else {
        setBackupStatus(
          'Mesclagem concluída: ' +
            res.added + ' novo(s), ' +
            res.updated + ' atualizado(s), ' +
            res.kept + ' mantido(s).',
          'success'
        );
      }
      loadDate(state.currentDate);
      renderHistoryView();
    });

    dom.btnCancelImport.addEventListener('click', function () {
      hideImportPanel();
      setBackupStatus('Importação cancelada.', '');
    });

    // Limpar tudo com confirmação em 2 etapas
    dom.btnClearAll.addEventListener('click', function () {
      if (dom.btnClearAll.disabled) {
        return;
      }
      if (!state.confirmClearAll) {
        state.confirmClearAll = true;
        dom.btnClearAll.classList.add('is-confirming');
        dom.btnClearAll.textContent = 'Confirmar limpeza total';
        dom.btnCancelClearAll.hidden = false;
        return;
      }
      state.dirty = false;
      if (state.saveTimer !== null) {
        clearTimeout(state.saveTimer);
        state.saveTimer = null;
      }
      getStorage().clearAll();
      resetClearAllConfirmation();
      hideImportPanel();
      loadDate(state.currentDate);
      renderHistoryView();
      setBackupStatus('Todos os registros foram apagados deste navegador.', 'success');
    });

    dom.btnCancelClearAll.addEventListener('click', resetClearAllConfirmation);

    // Tecla Escape cancela confirmações / painéis abertos
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') {
        return;
      }
      if (state.confirmDeleteDay) {
        resetDeleteDayConfirmation();
      }
      if (state.confirmClearAll) {
        resetClearAllConfirmation();
      }
      if (state.pendingImport) {
        hideImportPanel();
        setBackupStatus('Importação cancelada.', '');
      }
    });

    // Flush antes de sair da página
    global.addEventListener('pagehide', flushSave);
    global.addEventListener('beforeunload', flushSave);

    // Sincronização entre abas abertas
    getStorage().subscribe(function (reason) {
      if (reason !== 'external-sync') {
        return;
      }
      if (state.activeTab === 'historico') {
        renderHistoryView();
      }
      if (!state.dirty) {
        loadDate(state.currentDate);
        setSaveStatus('Atualizado a partir de outra aba.', false);
      } else {
        setSaveStatus('Outra aba alterou os dados. Suas edições aqui serão salvas ao finalizar.', true);
      }
    });
  }

  function init() {
    if (state.initialized) {
      return;
    }
    queryElements();
    if (!dom.tabHoje || !dom.panelHoje || !dom.entryDate) {
      return;
    }
    state.initialized = true;
    bindEvents();
    loadDate(getStorage().getTodayString());
    renderHistoryView();
  }

  global.IndividuacaoApp = {
    init: init,
    flushSave: flushSave,
    loadDate: loadDate,
    switchTab: switchTab,
    renderHistoryView: renderHistoryView
  };
})(window);
