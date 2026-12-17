/* Simulador dos serviços do Google Apps Script, para a DEMONSTRAÇÃO e para testes.
   Na versão real este arquivo não é usado: o app conversa com o Apps Script de verdade. */
(function (G) {
  var CHAVE = 'jb-demo-v2';
  var mem = { sheets: {}, props: {}, cache: {} };
  var LS = null;
  try { LS = G.localStorage; var s = LS && LS.getItem(CHAVE); if (s) mem = JSON.parse(s); } catch (e) { LS = null; }
  function salvar() { try { LS && LS.setItem(CHAVE, JSON.stringify(mem)); } catch (e) {} }

  function Sheet(nome) { this.nome = nome; if (!mem.sheets[nome]) mem.sheets[nome] = []; }
  Sheet.prototype = {
    rows: function () { return mem.sheets[this.nome]; },
    appendRow: function (r) { this.rows().push(r.map(String)); return this; },
    getDataRange: function () {
      var rows = this.rows();
      return { getValues: function () { return rows.map(function (r) { return r.slice(); }); } };
    },
    getRange: function (r, c, nr, nc) {
      var rows = this.rows();
      var self = {
        setNumberFormat: function () { return self; }, setFontWeight: function () { return self; },
        setValues: function (v) {
          for (var i = 0; i < v.length; i++) { while (rows.length < r + i) rows.push([]);
            for (var j = 0; j < v[i].length; j++) rows[r - 1 + i][c - 1 + j] = String(v[i][j]); }
          return self;
        }
      };
      return self;
    },
    deleteRow: function (i) { this.rows().splice(i - 1, 1); },
    setFrozenRows: function () {}
  };
  var ss = {
    getSheetByName: function (n) { return mem.sheets[n] ? new Sheet(n) : null; },
    insertSheet: function (n) { mem.sheets[n] = []; return new Sheet(n); }
  };

  function partes(d, tz) {
    var f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    var o = {}; f.formatToParts(d).forEach(function (p) { o[p.type] = p.value; }); return o;
  }
  G.Utilities = {
    formatDate: function (d, tz, fmt) {
      var p = partes(d, tz);
      return fmt.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day)
        .replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second).replace(/^H$/, String(+p.hour));
    },
    getUuid: function () { return (G.crypto && G.crypto.randomUUID) ? G.crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now(); },
    sleep: function () {}
  };
  G.SpreadsheetApp = { getActiveSpreadsheet: function () { return ss; } };
  G.LockService = { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } };
  G.PropertiesService = { getScriptProperties: function () { return {
    getProperty: function (k) { return mem.props[k] == null ? null : mem.props[k]; },
    setProperty: function (k, v) { mem.props[k] = String(v); }
  }; } };
  G.CacheService = { getScriptCache: function () { return {
    get: function (k) { return mem.cache[k] || null; }, put: function (k, v) { mem.cache[k] = v; }
  }; } };
  G.ContentService = {
    MimeType: { JSON: 'json' },
    createTextOutput: function (t) { return { texto: t, setMimeType: function () { return this; } }; }
  };
  G.UrlFetchApp = { enviados: [], fetch: function (url, o) { this.enviados.push({ url: url, corpo: o.payload }); return { getResponseCode: function () { return 200; }, getContentText: function () { return '{}'; } }; } };
  G.ScriptApp = { getProjectTriggers: function () { return []; }, deleteTrigger: function () {},
    newTrigger: function () { var b = { timeBased: function () { return b; }, everyHours: function () { return b; }, create: function () {} }; return b; } };

  /* API usada pelo app quando não há servidor configurado */
  G.GAS_DEMO = {
    chamar: function (dados) {
      var r = G.doPost({ postData: { contents: JSON.stringify(dados) } });
      salvar();
      return JSON.parse(r.texto);
    },
    mem: function () { return mem; },
    salvar: salvar,
    apagar: function () { mem = { sheets: {}, props: {}, cache: {} }; salvar(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
