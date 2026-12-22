// ========================================
// CAMADA DE ARMAZENAMENTO VERSIONADA
// localStorage com fallback em memória e sync entre abas
// ========================================

(function (global) {
  'use strict';

  var STORAGE_KEY = 'registro-individuacao:v1';
  var SCHEMA_NAME = 'registro-individuacao';
  var SCHEMA_VERSION = 1;

  var VALID_STATES = ['foco', 'cansaco', 'tensao', 'clareza'];
  var VALID_DECISION_CATEGORIES = ['trabalho', 'dinheiro', 'limites', 'relacionamentos'];
  var VALID_PROMPT_CATEGORIES = ['persona', 'sombra', 'limites'];
  var FORBIDDEN_KEYS = { __proto__: true, constructor: true, prototype: true };

  var STATE_LABELS = {
    foco: 'Foco',
    cansaco: 'Cansaço',
    tensao: 'Tensão',
    clareza: 'Clareza'
  };

  var DECISION_CATEGORY_LABELS = {
    trabalho: 'Trabalho',
    dinheiro: 'Dinheiro',
    limites: 'Limites',
    relacionamentos: 'Relacionamentos'
  };

  var MAX_LENGTHS = {
    focus: 500,
    promptId: 64,
    promptText: 500,
    reflection: 25000,
    nightly: 15000,
    decisionChoice: 1000,
    decisionReason: 15000
  };

  var memoryRaw = null;
  var persistent = true;
  var listeners = [];
  var storageListenerBound = false;

  function createEmptyStore() {
    return {
      schema: SCHEMA_NAME,
      version: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      entries: {}
    };
  }

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isValidDateString(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return false;
    }
    var parts = str.split('-');
    var year = parseInt(parts[0], 10);
    var month = parseInt(parts[1], 10);
    var day = parseInt(parts[2], 10);
    if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
      return false;
    }
    var check = new Date(Date.UTC(year, month - 1, day));
    return (
      check.getUTCFullYear() === year &&
      check.getUTCMonth() === month - 1 &&
      check.getUTCDate() === day
    );
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function isValidISODate(value) {
    if (typeof value !== 'string' || value.length < 10) {
      return false;
    }
    return !isNaN(Date.parse(value));
  }

  function getTodayString() {
    var now = new Date();
    var y = String(now.getFullYear());
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function shiftDate(dateStr, deltaDays) {
    if (!isValidDateString(dateStr)) {
      return getTodayString();
    }
    var parts = dateStr.split('-');
    var dt = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    var y = String(dt.getUTCFullYear());
    var m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    var d = String(dt.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function hasDecisionContent(entry) {
    if (!entry || !entry.decision) {
      return false;
    }
    return Boolean(
      (entry.decision.category && entry.decision.category.trim()) ||
      (entry.decision.choice && entry.decision.choice.trim()) ||
      (entry.decision.reason && entry.decision.reason.trim())
    );
  }

  function hasEntryContent(entry) {
    if (!entry) {
      return false;
    }
    return Boolean(
      (entry.state && entry.state.trim()) ||
      (entry.focus && entry.focus.trim()) ||
      (entry.reflection && entry.reflection.trim()) ||
      (entry.nightly && entry.nightly.trim()) ||
      hasDecisionContent(entry)
    );
  }

  function cloneEntry(entry) {
    return {
      date: entry.date,
      state: entry.state || '',
      focus: entry.focus || '',
      promptId: entry.promptId || '',
      promptCategory: entry.promptCategory || '',
      promptText: entry.promptText || '',
      reflection: entry.reflection || '',
      nightly: entry.nightly || '',
      decision: {
        category: entry.decision ? entry.decision.category || '' : '',
        choice: entry.decision ? entry.decision.choice || '' : '',
        reason: entry.decision ? entry.decision.reason || '' : ''
      },
      updatedAt: entry.updatedAt || ''
    };
  }

  function sanitizeEntry(dateKey, rawEntry) {
    if (!isPlainObject(rawEntry)) {
      return { ok: false, error: 'Registro inválido para a data ' + dateKey + '.' };
    }
    if (!isValidDateString(dateKey)) {
      return { ok: false, error: 'Data inválida encontrada no backup: ' + dateKey + '.' };
    }
    if (rawEntry.date !== undefined && rawEntry.date !== dateKey) {
      return { ok: false, error: 'Data divergente no registro ' + dateKey + '.' };
    }

    var state = rawEntry.state === undefined ? '' : rawEntry.state;
    if (typeof state !== 'string' || (state !== '' && VALID_STATES.indexOf(state) === -1)) {
      return { ok: false, error: 'Estado inválido no registro ' + dateKey + '.' };
    }

    var promptCategory = rawEntry.promptCategory === undefined ? '' : rawEntry.promptCategory;
    if (
      typeof promptCategory !== 'string' ||
      (promptCategory !== '' && VALID_PROMPT_CATEGORIES.indexOf(promptCategory) === -1)
    ) {
      return { ok: false, error: 'Categoria de pergunta inválida no registro ' + dateKey + '.' };
    }

    var textFields = ['focus', 'promptId', 'promptText', 'reflection', 'nightly'];
    var cleaned = {};
    for (var i = 0; i < textFields.length; i += 1) {
      var field = textFields[i];
      var val = rawEntry[field] === undefined ? '' : rawEntry[field];
      if (typeof val !== 'string') {
        return { ok: false, error: 'Campo "' + field + '" inválido no registro ' + dateKey + '.' };
      }
      if (val.length > MAX_LENGTHS[field]) {
        return { ok: false, error: 'Campo "' + field + '" excede o limite permitido em ' + dateKey + '.' };
      }
      cleaned[field] = val;
    }

    var decisionRaw = rawEntry.decision === undefined ? {} : rawEntry.decision;
    if (!isPlainObject(decisionRaw)) {
      return { ok: false, error: 'Bloco de decisão inválido no registro ' + dateKey + '.' };
    }

    var decCat = decisionRaw.category === undefined ? '' : decisionRaw.category;
    if (typeof decCat !== 'string' || (decCat !== '' && VALID_DECISION_CATEGORIES.indexOf(decCat) === -1)) {
      return { ok: false, error: 'Categoria de decisão inválida em ' + dateKey + '.' };
    }

    var decChoice = decisionRaw.choice === undefined ? '' : decisionRaw.choice;
    var decReason = decisionRaw.reason === undefined ? '' : decisionRaw.reason;
    if (typeof decChoice !== 'string' || decChoice.length > MAX_LENGTHS.decisionChoice) {
      return { ok: false, error: 'Escolha inválida no bloco de decisão em ' + dateKey + '.' };
    }
    if (typeof decReason !== 'string' || decReason.length > MAX_LENGTHS.decisionReason) {
      return { ok: false, error: 'Motivo inválido no bloco de decisão em ' + dateKey + '.' };
    }

    var updatedAt = rawEntry.updatedAt === undefined ? '' : rawEntry.updatedAt;
    if (updatedAt !== '' && !isValidISODate(updatedAt)) {
      return { ok: false, error: 'Data de atualização inválida em ' + dateKey + '.' };
    }

    return {
      ok: true,
      entry: {
        date: dateKey,
        state: state,
        focus: cleaned.focus,
        promptId: cleaned.promptId,
        promptCategory: promptCategory,
        promptText: cleaned.promptText,
        reflection: cleaned.reflection,
        nightly: cleaned.nightly,
        decision: {
          category: decCat,
          choice: decChoice,
          reason: decReason
        },
        updatedAt: updatedAt || new Date().toISOString()
      }
    };
  }

  function validateStoreObject(raw) {
    if (!isPlainObject(raw)) {
      return { ok: false, error: 'O arquivo precisa conter um objeto JSON válido.' };
    }
    if (raw.schema !== SCHEMA_NAME) {
      return { ok: false, error: 'Schema incompatível. Esperado "' + SCHEMA_NAME + '".' };
    }
    if (raw.version !== SCHEMA_VERSION) {
      return { ok: false, error: 'Versão de backup não suportada (esperada versão ' + SCHEMA_VERSION + ').' };
    }
    if (raw.updatedAt !== undefined && raw.updatedAt !== '' && !isValidISODate(raw.updatedAt)) {
      return { ok: false, error: 'Campo updatedAt inválido no arquivo de backup.' };
    }
    if (!isPlainObject(raw.entries)) {
      return { ok: false, error: 'Campo "entries" ausente ou inválido no backup.' };
    }

    var cleanEntries = {};
    var keys = Object.keys(raw.entries);
    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      if (FORBIDDEN_KEYS[key]) {
        return { ok: false, error: 'Chave não permitida encontrada no arquivo de backup.' };
      }
      var result = sanitizeEntry(key, raw.entries[key]);
      if (!result.ok) {
        return result;
      }
      if (hasEntryContent(result.entry)) {
        cleanEntries[key] = result.entry;
      }
    }

    return {
      ok: true,
      store: {
        schema: SCHEMA_NAME,
        version: SCHEMA_VERSION,
        updatedAt: raw.updatedAt || new Date().toISOString(),
        entries: cleanEntries
      }
    };
  }

  function readRaw() {
    try {
      var value = global.localStorage.getItem(STORAGE_KEY);
      persistent = true;
      return value;
    } catch (e) {
      persistent = false;
      return memoryRaw;
    }
  }

  function writeRaw(serialized) {
    memoryRaw = serialized;
    try {
      global.localStorage.setItem(STORAGE_KEY, serialized);
      persistent = true;
      return true;
    } catch (e) {
      persistent = false;
      return false;
    }
  }

  function loadStore() {
    var raw = readRaw();
    if (!raw) {
      return createEmptyStore();
    }
    try {
      var parsed = JSON.parse(raw);
      var validation = validateStoreObject(parsed);
      if (validation.ok) {
        return validation.store;
      }
      return createEmptyStore();
    } catch (e) {
      return createEmptyStore();
    }
  }

  function saveStore(store) {
    store.updatedAt = new Date().toISOString();
    var serialized = JSON.stringify(store);
    return writeRaw(serialized);
  }

  function emitChange(reason, payload) {
    for (var i = 0; i < listeners.length; i += 1) {
      try {
        listeners[i](reason, payload);
      } catch (e) {
        // Evita que erro em um ouvinte interrompa os demais
      }
    }
  }

  function bindStorageListener() {
    if (storageListenerBound || typeof global.addEventListener !== 'function') {
      return;
    }
    storageListenerBound = true;
    global.addEventListener('storage', function (event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        emitChange('external-sync', { key: event.key });
      }
    });
  }

  function subscribe(callback) {
    if (typeof callback !== 'function') {
      return function () {};
    }
    bindStorageListener();
    listeners.push(callback);
    return function () {
      var idx = listeners.indexOf(callback);
      if (idx >= 0) {
        listeners.splice(idx, 1);
      }
    };
  }

  function getEntry(dateStr) {
    if (!isValidDateString(dateStr)) {
      return null;
    }
    var store = loadStore();
    var entry = store.entries[dateStr];
    return entry ? cloneEntry(entry) : null;
  }

  function saveEntry(entry) {
    if (!entry || !isValidDateString(entry.date)) {
      return { ok: false, error: 'Data inválida para salvar registro.', persistent: persistent };
    }
    var validated = sanitizeEntry(entry.date, {
      date: entry.date,
      state: entry.state || '',
      focus: entry.focus || '',
      promptId: entry.promptId || '',
      promptCategory: entry.promptCategory || '',
      promptText: entry.promptText || '',
      reflection: entry.reflection || '',
      nightly: entry.nightly || '',
      decision: {
        category: entry.decision ? entry.decision.category || '' : '',
        choice: entry.decision ? entry.decision.choice || '' : '',
        reason: entry.decision ? entry.decision.reason || '' : ''
      },
      updatedAt: new Date().toISOString()
    });

    if (!validated.ok) {
      return { ok: false, error: validated.error, persistent: persistent };
    }

    var store = loadStore();
    var deleted = false;
    if (!hasEntryContent(validated.entry)) {
      if (store.entries[entry.date]) {
        delete store.entries[entry.date];
        deleted = true;
      } else {
        return { ok: true, deleted: false, savedAt: null, persistent: persistent };
      }
    } else {
      store.entries[entry.date] = validated.entry;
    }

    var savedPersistent = saveStore(store);
    emitChange('save', { date: entry.date, deleted: deleted });
    return {
      ok: true,
      deleted: deleted,
      savedAt: validated.entry.updatedAt,
      persistent: savedPersistent
    };
  }

  function deleteEntry(dateStr) {
    if (!isValidDateString(dateStr)) {
      return false;
    }
    var store = loadStore();
    if (!store.entries[dateStr]) {
      return false;
    }
    delete store.entries[dateStr];
    saveStore(store);
    emitChange('delete', { date: dateStr });
    return true;
  }

  function clearAll() {
    var store = createEmptyStore();
    memoryRaw = JSON.stringify(store);
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      persistent = true;
    } catch (e) {
      persistent = false;
    }
    emitChange('clear', {});
    return true;
  }

  function getAllEntries() {
    var store = loadStore();
    var dates = Object.keys(store.entries).sort().reverse();
    var list = [];
    for (var i = 0; i < dates.length; i += 1) {
      list.push(cloneEntry(store.entries[dates[i]]));
    }
    return list;
  }

  function getAvailableMonths() {
    var entries = getAllEntries();
    var map = {};
    var months = [];
    for (var i = 0; i < entries.length; i += 1) {
      var ym = entries[i].date.slice(0, 7);
      if (!map[ym]) {
        map[ym] = true;
        months.push(ym);
      }
    }
    return months;
  }

  function entryMatchesQuery(entry, normalizedQuery) {
    if (!normalizedQuery) {
      return true;
    }
    var parts = [
      entry.date,
      STATE_LABELS[entry.state] || '',
      entry.focus,
      entry.promptText,
      entry.reflection,
      entry.nightly,
      entry.decision ? DECISION_CATEGORY_LABELS[entry.decision.category] || '' : '',
      entry.decision ? entry.decision.choice : '',
      entry.decision ? entry.decision.reason : ''
    ];
    var haystack = normalizeText(parts.join(' '));
    return haystack.indexOf(normalizedQuery) !== -1;
  }

  function filterEntries(options) {
    var opts = options || {};
    var month = typeof opts.month === 'string' ? opts.month.trim() : '';
    var state = typeof opts.state === 'string' ? opts.state.trim() : '';
    var onlyDecisions = opts.onlyDecisions === true;
    var query = normalizeText(typeof opts.query === 'string' ? opts.query.trim() : '');

    var all = getAllEntries();
    var results = [];
    for (var i = 0; i < all.length; i += 1) {
      var entry = all[i];
      if (month && entry.date.slice(0, 7) !== month) {
        continue;
      }
      if (state && entry.state !== state) {
        continue;
      }
      if (onlyDecisions && !hasDecisionContent(entry)) {
        continue;
      }
      if (!entryMatchesQuery(entry, query)) {
        continue;
      }
      results.push(entry);
    }
    return results;
  }

  function getOnThisDay(referenceDateStr) {
    var ref = isValidDateString(referenceDateStr) ? referenceDateStr : getTodayString();
    var refYearMonth = ref.slice(0, 7);
    var refDay = ref.slice(8, 10);
    var all = getAllEntries();
    var matches = [];
    for (var i = 0; i < all.length; i += 1) {
      var entry = all[i];
      if (entry.date.slice(8, 10) === refDay && entry.date.slice(0, 7) < refYearMonth) {
        matches.push(entry);
      }
    }
    return matches;
  }

  function replaceStore(validStore) {
    var validation = validateStoreObject(validStore);
    if (!validation.ok) {
      return validation;
    }
    var okPersistent = saveStore(validation.store);
    emitChange('import', { mode: 'replace', count: Object.keys(validation.store.entries).length });
    return {
      ok: true,
      count: Object.keys(validation.store.entries).length,
      persistent: okPersistent
    };
  }

  function mergeStore(validStore) {
    var validation = validateStoreObject(validStore);
    if (!validation.ok) {
      return validation;
    }
    var current = loadStore();
    var incomingKeys = Object.keys(validation.store.entries);
    var added = 0;
    var updated = 0;
    var kept = 0;

    for (var i = 0; i < incomingKeys.length; i += 1) {
      var dateKey = incomingKeys[i];
      var incomingEntry = validation.store.entries[dateKey];
      var existingEntry = current.entries[dateKey];
      if (!existingEntry) {
        current.entries[dateKey] = cloneEntry(incomingEntry);
        added += 1;
      } else {
        var existingTime = Date.parse(existingEntry.updatedAt) || 0;
        var incomingTime = Date.parse(incomingEntry.updatedAt) || 0;
        if (incomingTime >= existingTime) {
          current.entries[dateKey] = cloneEntry(incomingEntry);
          updated += 1;
        } else {
          kept += 1;
        }
      }
    }

    var okPersistent = saveStore(current);
    emitChange('import', { mode: 'merge', added: added, updated: updated, kept: kept });
    return {
      ok: true,
      added: added,
      updated: updated,
      kept: kept,
      total: Object.keys(current.entries).length,
      persistent: okPersistent
    };
  }

  function getStats() {
    var all = getAllEntries();
    var decisions = 0;
    for (var i = 0; i < all.length; i += 1) {
      if (hasDecisionContent(all[i])) {
        decisions += 1;
      }
    }
    return {
      total: all.length,
      decisions: decisions
    };
  }

  function isPersistent() {
    return persistent;
  }

  global.IndividuacaoStorage = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_NAME: SCHEMA_NAME,
    SCHEMA_VERSION: SCHEMA_VERSION,
    STATE_LABELS: STATE_LABELS,
    DECISION_CATEGORY_LABELS: DECISION_CATEGORY_LABELS,
    getTodayString: getTodayString,
    shiftDate: shiftDate,
    isValidDateString: isValidDateString,
    hasDecisionContent: hasDecisionContent,
    hasEntryContent: hasEntryContent,
    normalizeText: normalizeText,
    loadStore: loadStore,
    validateStoreObject: validateStoreObject,
    getEntry: getEntry,
    saveEntry: saveEntry,
    deleteEntry: deleteEntry,
    clearAll: clearAll,
    getAllEntries: getAllEntries,
    getAvailableMonths: getAvailableMonths,
    filterEntries: filterEntries,
    getOnThisDay: getOnThisDay,
    mergeStore: mergeStore,
    replaceStore: replaceStore,
    getStats: getStats,
    isPersistent: isPersistent,
    subscribe: subscribe
  };
})(window);
