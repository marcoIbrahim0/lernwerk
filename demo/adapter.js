/* Lernwerk demo adapter: gives the page the same claude.use("db" | "tts" | "downloads")
   interface it gets inside a Claude artifact, backed by localStorage and the browser's speech engine. */
(function () {
  "use strict";
  var KEY = "lernwerk:v1";
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  function fresh() {
    var seed = window.__SEED__, t = today(), s = {};
    ["words", "grammar", "phrases", "topics"].forEach(function (c) {
      s[c] = {};
      seed[c].forEach(function (o) {
        var x = Object.assign({}, o); delete x.id;
        if (!x.due) x.due = t;
        if (!x.last) x.last = t;
        s[c][o.id] = x;
      });
    });
    s.meta = { plan: seed.plan };
    s.sessions = {}; s.evals = {}; s.mistakes = {};
    return s;
  }
  var state;
  try { state = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { state = null; }
  if (!state) state = fresh();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var listeners = [];
  function notify(col) { listeners.slice().forEach(function (l) { if (l.col === col) l.fire(); }); }
  function snapOf(col) {
    var items = state[col] || {};
    return {
      metadata: { fromCache: false },
      docs: Object.keys(items).map(function (id) {
        return { id: id, exists: true, data: function () { return Object.freeze(Object.assign({}, items[id])); } };
      })
    };
  }
  function split(path) { var i = path.lastIndexOf("/"); return [path.slice(0, i), path.slice(i + 1)]; }

  var db = {
    collection: function (col) {
      return {
        get: function () { return Promise.resolve(snapOf(col)); },
        onSnapshot: function (ok) {
          var l = { col: col, fire: function () { ok(snapOf(col)); } };
          listeners.push(l); setTimeout(l.fire, 0);
          return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
        }
      };
    },
    doc: function (path) {
      var p = split(path), col = p[0], id = p[1];
      function snap() {
        var v = (state[col] || {})[id];
        return { exists: v !== undefined, id: id, data: function () { return Object.freeze(Object.assign({}, v)); } };
      }
      return {
        get: function () { return Promise.resolve(snap()); },
        onSnapshot: function (ok) {
          var l = { col: col, fire: function () { ok(snap()); } };
          listeners.push(l); setTimeout(l.fire, 0);
          return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
        },
        set: function (obj) { (state[col] = state[col] || {})[id] = Object.assign({}, obj); persist(); notify(col); return Promise.resolve(); },
        update: function (obj) { var c = (state[col] = state[col] || {}); c[id] = Object.assign({}, c[id], obj); persist(); notify(col); return Promise.resolve(); }
      };
    }
  };

  var tts = typeof speechSynthesis !== "undefined" ? {
    speak: function (text, opt) {
      return new Promise(function (res) {
        var u = new SpeechSynthesisUtterance(text);
        u.lang = (opt && opt.language === "de") ? "de-DE" : ((opt && opt.language) || "de-DE");
        u.onend = res; u.onerror = res;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      });
    }
  } : null;

  var downloads = {
    save: function (f) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([f.data], { type: "text/plain" }));
      a.download = f.filename; document.body.appendChild(a); a.click(); a.remove();
      return Promise.resolve();
    }
  };

  window.claude = { use: function (name) { return Promise.resolve(name === "db" ? db : name === "tts" ? tts : name === "downloads" ? downloads : null); } };
  window.__lernwerkReset = function () { localStorage.removeItem(KEY); location.reload(); };
  window.__lernwerkExport = function () { return JSON.stringify(state, null, 2); };
})();
