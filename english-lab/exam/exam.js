/* Hadash Academy · English Lab · Examen para estudiantes
   La maestra crea el examen en /english-lab/exam/crear/ y envía el link (…/exam/?id=XXXX).
   El estudiante entra con su código, hace las 4 habilidades (listening, reading, writing, speaking),
   cada una sobre 25 puntos, con preguntas al azar y adaptativas (nivel 1–3) sacadas de las unidades escogidas.
   El resultado se guarda en el puente de Sunny (acción exam_save) y la maestra lo ve en /maestra. */
(function () {
  'use strict';
  var URL_ = 'https://hadash-sunny.dream-inenglish25.workers.dev/';
  var app = document.getElementById('app');
  var BOOKS = { 'junior-a1': 'Junior A1', 'junior-a2': 'Junior A2', 'junior-b1': 'Junior B1', 'teen-a1': 'Teen A1', 'teen-a2': 'Teen A2', 'teen-b1': 'Teen B1' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function norm(s) { return String(s).toLowerCase().replace(/[’‘`]/g, "'").normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function device() { var d = store('hadash-device'); if (!/^[a-z0-9-]{16,64}$/i.test(d || '')) { d = crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(16) + Math.random().toString(16).slice(2) + 'abcdef0123'); store('hadash-device', d); } return d; }
  function api(body) {
    return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ device: device() }, body)) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function b64dec(s) { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } }

  /* ---------- voz en inglés (voices.js escoge las voces naturales) ---------- */
  var S = window.speechSynthesis;
  function voicesEN() { return ((S && S.getVoices()) || []).filter(function (v) { return /^en[-_]us/i.test(v.lang); }); }
  /* Voz robusta: espera las voces, respira después de cancel() (Chrome pierde el speak() inmediato),
     y si la voz no arranca en 2,5 s (las voces "online" de Google a veces fallan sin avisar) reintenta con una voz instalada. */
  var KEEPU = [];
  function voicesReady() { return new Promise(function (res) { if (!S || S.getVoices().length) return res(); var t = setTimeout(res, 1500); try { S.addEventListener('voiceschanged', function h() { clearTimeout(t); S.removeEventListener('voiceschanged', h); res(); }); } catch (e) {} }); }
  function localLike(v) {
    var L = voicesEN().filter(function (x) { return x.localService; }); if (!L.length) return null;
    var fem = v && /zira|aria|jenny|samantha|female|woman|susan|hazel|libby|sonia|ava|emma|michelle/i.test(v.name);
    var mal = v && /david|mark|guy|male|daniel|george|ryan|christopher|eric|andrew|alex|fred/i.test(v.name);
    return L.filter(function (x) { return fem ? /zira|aria|jenny|samantha|female|susan|hazel|libby|sonia|ava|emma|michelle/i.test(x.name) : mal ? /david|mark|guy|male|daniel|george|ryan|christopher|eric|andrew|alex|fred/i.test(x.name) : true; })[0] || L[0];
  }
  function speakOne(t, v, pitch) {
    return voicesReady().then(function () { return new Promise(function (res) {
      var fin = false, end = function () { if (!fin) { fin = true; res(); } };
      function go(voice, attempt) {
        var started = false, dead = false, u = new SpeechSynthesisUtterance(t); KEEPU.push(u); if (KEEPU.length > 12) KEEPU.shift();
        u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = 0.92; u.pitch = pitch || 1; u.volume = 1;
        u.onstart = function () { started = true; };
        u.onend = function () { if (!dead) end(); };
        u.onerror = function () { if (dead) return; if (!started && attempt < 2) retry(); else end(); };
        try { S.resume(); } catch (e) {}
        S.speak(u);
        var guard = setTimeout(function () { if (!started && !fin && attempt < 2) retry(); }, 2500);
        function retry() { clearTimeout(guard); if (fin || dead) return; dead = true; try { S.cancel(); } catch (e) {} setTimeout(function () { go(attempt === 0 ? localLike(voice) : null, attempt + 1); }, 150); }
        setTimeout(function () { if (!dead) end(); }, 20000);
      }
      setTimeout(function () { go(v, 0); }, 60);
    }); });
  }
  function speak(t) { if (!S) return Promise.resolve(); S.cancel(); var vs = voicesEN(); return speakOne(String(t), window.HV ? window.HV.forWho('narrator') : vs[0]); }
  /* Cada personaje con su voz: mujer o hombre según el nombre (voices.js), y un tono distinto para cada uno,
     así se distinguen aunque la computadora tenga pocas voces. Antes de cada línea se dice el nombre,
     para que el estudiante sepa quién habla (Javier, Luisa...). */
  var PITCH = [1, 1, 1, 1, 1, 1]; // sin cambiar el tono: cambiarlo hacía que algunas voces se oyeran borrosas
  function speakDialogue(lines) {
    if (!S) return Promise.resolve(); try { S.cancel(); } catch (e) {}
    var vs = voicesEN(), who = {}, n = 0;
    lines.forEach(function (l) { if (!(l[0] in who)) who[l[0]] = n++; });
    var narr = window.HV ? window.HV.forWho('narrator') : vs[0], p = Promise.resolve(), last = null;
    lines.forEach(function (l) {
      p = p.then(function () {
        var v = window.HV ? window.HV.forWho(l[0]) : (vs.length ? vs[who[l[0]] % vs.length] : null);
        var say = function () { return speakOne(l[1], v, PITCH[who[l[0]] % PITCH.length]); };
        if (l[0] === last) return say();
        last = l[0];
        return speakOne(l[0] + '.', narr, 1).then(function () { return new Promise(function (r) { setTimeout(r, 150); }); }).then(say);
      });
    });
    return p;
  }

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* ================================================================ INICIO */
  var CFG = null, BANK = null, WHO = null;
  function start() {
    var q = new URLSearchParams(location.search), id = q.get('id'), c = q.get('c');
    if (c) { CFG = b64dec(c); if (CFG) CFG.id = CFG.id || ('L' + hash(c)); }
    if (!id && !CFG) return fatal('This exam link is not complete. Ask your teacher for the link again.');
    login(id);
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36).slice(0, 8); }
  function fatal(msg) { app.innerHTML = head('English exam', '') + '<main class="wrap"><section class="card"><p class="warn">' + esc(msg) + '</p></section></main>'; }
  function head(t, s) {
    return '<header class="top"><div class="wrap"><div class="bar"><b>HADASH ACADEMY</b> · English exam</div><h1>' + esc(t) + '</h1>' + (s ? '<p>' + s + '</p>' : '') + '</div></header>';
  }
  function login(id, msg) {
    var code = store('hadash-sunny-code') || '';
    app.innerHTML = head(CFG ? CFG.title : 'English exam', CFG ? esc(BOOKS[CFG.book] || '') + ' · Units ' + CFG.from + '–' + CFG.to : 'Hadash Academy') +
      '<main class="wrap"><section class="card"><h2>🎫 Your student code</h2>' + (msg ? '<p class="warn">' + esc(msg) + '</p>' : '') +
      '<p class="hint">Type your Hadash Academy student code and your name to start the exam.</p>' +
      '<form id="lf"><label class="lbl" for="lc">🎫 Student code</label><input id="lc" value="' + esc(code) + '" placeholder="HADASH-…" autocomplete="off" aria-label="Student code">' +
      '<label class="lbl" for="ln">🙂 Your name</label><input id="ln" value="' + esc(store('hadash-student-name') || '') + '" placeholder="First and last name" autocomplete="name" maxlength="60" aria-label="Your name">' +
      '<p class="hint" style="margin-top:6px">If your teacher already saved your name, it appears by itself.</p>' +
      '<button class="btn" type="submit" style="margin-top:10px">Start</button></form></section></main>';
    $('#lf').onsubmit = function (e) {
      e.preventDefault(); var v = $('#lc').value.trim().toUpperCase(); if (!v) return; $('#lf button').disabled = true;
      api({ code: v, action: 'check' }).then(function (j) {
        if (j._status === 401) return login(id, 'That code did not work. Check it or ask your teacher.');
        if (j._status === 409) return login(id, 'This code is active on another device. Ask your teacher to release it.');
        /* el nombre: el que guardó la maestra con la matrícula; si no hay, el que escribió el estudiante */
        var typed = ($('#ln') && $('#ln').value || '').replace(/[<>]/g, '').trim().slice(0, 60), nm = (j.name || '').trim() || typed;
        if (!nm) { $('#lf button').disabled = false; $('#ln').focus(); $('#ln').style.borderColor = '#C0392B'; return; }
        if (typed) store('hadash-student-name', typed);
        store('hadash-sunny-code', v); WHO = { code: v, name: nm };
        if (CFG) return loadBank();
        api({ code: v, action: 'exam_get', id: id }).then(function (k) {
          if (k._status === 200 && k.exam) { CFG = k.exam; CFG.id = id; loadBank(); }
          else login(id, k._status === 404 ? 'This exam does not exist or was closed. Ask your teacher.' : 'Could not open the exam. Check your internet and try again.');
        }).catch(function () { login(id, 'Could not open the exam. Check your internet and try again.'); });
      }).catch(function () { login(id, 'Could not check your code. Check your internet and try again.'); });
    };
    sendPending();
  }
  function loadBank() {
    if (!BOOKS[CFG.book]) return fatal('This exam link is not valid.');
    var s = document.createElement('script'); s.src = 'bank/' + CFG.book + '.js?v=2';
    s.onload = function () { BANK = window.EXBANK; ready(); };
    s.onerror = function () { fatal('Could not load the exam. Check your internet and try again.'); };
    document.head.appendChild(s);
  }

  /* ================================================================ PREGUNTAS */
  var SK = [['l', '👂', 'Listening'], ['r', '📖', 'Reading'], ['w', '✍️', 'Writing'], ['s', '🗣️', 'Speaking']];
  function units() { return BANK.units.filter(function (u) { return u.n >= CFG.from && u.n <= CFG.to; }); }
  function allAnswers(key) { var a = []; units().forEach(function (u) { (u[key] || []).forEach(function (x) { a.push(x); }); }); return a; }
  function opts3(right, pool) {
    var others = shuffle(pool.filter(function (x) { return norm(x) !== norm(right); })).filter(function (x, i, arr) { return arr.map(norm).indexOf(norm(x)) === i; }).slice(0, 2);
    return others.length < 2 ? null : shuffle([right].concat(others));
  }
  /* Coherencia: las opciones falsas son del MISMO tipo que la respuesta (si preguntan "Who…?", todas son personas;
     si preguntan "How long…?", todas son tiempos), nunca una mezcla. */
  function qtype(q) {
    var t = String(q).toLowerCase().trim();
    if (/^(who|whose)\b/.test(t)) return 'who';
    if (/^how (many|much)\b/.test(t)) return 'num';
    if (/^how old\b/.test(t)) return 'age';
    if (/^how (long|late|often|far)\b/.test(t)) return t.split(' ')[1];
    if (/^(when|what time|what day|what year|what month)\b/.test(t)) return 'when';
    if (/^where\b/.test(t)) return 'where';
    if (/^why\b/.test(t)) return 'why';
    var hw = t.match(/^how\s+(\w+)/); if (hw && !/^(do|does|did|can|could|is|are|was|were|will|would|has|have|had|should)$/.test(hw[1])) return 'how-' + hw[1];
    if (/^how\b/.test(t)) return 'how';
    if (/^(is|are|am|do|does|did|can|could|was|were|has|have|had|will|would|should)\b/.test(t)) return 'yn';
    if (/\bname\b/.test(t) && /^what/.test(t)) return 'name';
    var wh = t.match(/^which\s+(\w+)/); if (wh) return 'which-' + wh[1];
    var m = t.match(/^what\s+(\w+)/); if (m && /^(color|colour|sport|food|animal|grade|subject|job|instrument|photo|is|are)$/.test(m[1])) return 'what-' + m[1];
    if (/^what\b.*\b(do|does|did|doing|will|would|can|make)\b/.test(t)) return 'what-do';
    return 'what';
  }
  function wc(x) { return String(x).split(/\s+/).length; }
  /* forma de la respuesta: oración completa, "because…", "to…", lugar/tiempo con preposición, número, -ing, cita o nombre */
  var NUMW = /^(\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|a hundred|about|more|less|over|almost)\b/;
  function shape(a) {
    var t = String(a).trim().replace(/^[“"]/, function (m) { return m; }), l = t.toLowerCase(), w = l.replace(/[.,!?]/g, '').split(/\s+/);
    if (/^[“"«]/.test(t)) return 'quote';
    if (/^because\b/.test(l)) return 'because';
    if (/^to\s/.test(l)) return 'to';
    if (/^(i|you|he|she|it|we|they|there|that|this|these|those)\b/.test(l) && w.length >= 2) return 'clause';
    if (NUMW.test(l)) return 'num';
    if (/^(in|at|on|under|near|inside|behind|next|from|into|by|with|for|after|before|during|around|between|across|outside|last|every)\b/.test(l)) return 'pp';
    if (/^\w+ing\b/.test(l) && !/^(nothing|something|everything|morning|evening|spring|king|ring|thing|string|ceiling|building|wedding|clothing|painting|meeting|reading|swimming|camping)$/.test(w[0])) return 'ing';
    if (w.length >= 3 && !/,/.test(t) && w.slice(1).some(function (x) { return /^(is|are|was|were|has|have|had|can|will|likes|loves|wants|goes|finds|gets|makes|says|said|went|found|got|made|took|gave|saw|did|does)$/.test(x); })) return 'clause';
    return 'np';
  }
  /* Tipos claros (quién, cuántos, cuándo, dónde, por qué…): opciones de todo el libro. Tipos vagos ("What…?"):
     solo opciones de la MISMA lectura y con la misma forma; si no alcanza, se usa otra pregunta (verdadero/falso). */
  var STRONG = /^(who|num|age|long|late|often|far|when|where|why|name|yn|how-old|how-tall|how-fast|how-big)$/;
  function qaOpts(q, unitPool, widePool) {
    var ty = qtype(q[0]), right = q[1], n = wc(right), sh = shape(right);
    function from(pool) {
      var same = (pool || []).filter(function (x) { return qtype(x[0]) === ty && shape(x[1]) === sh && norm(x[1]) !== norm(right); });
      if (!STRONG.test(ty) || sh === 'clause' || sh === 'because' || sh === 'to') same = same.filter(function (x) { return Math.abs(wc(x[1]) - n) <= Math.max(2, Math.round(n / 2)); });
      return opts3(right, same.map(function (x) { return x[1]; }));
    }
    return from(unitPool) || (STRONG.test(ty) && sh !== 'clause' ? from(widePool) : null);
  }
  function bankQA() { var a = []; BANK.units.forEach(function (u) { (u.qa || []).forEach(function (x) { a.push(x); }); }); return a; }
  /* Cada generador devuelve un ítem nuevo para la habilidad y el nivel, o null si no hay material */
  /* Cada habilidad usa material DISTINTO del libro, para que una parte no le dé las respuestas a otra:
     Listening = diálogos (huecos, quién lo dice) y conversaciones del Workbook · Reading = textos de lectura
     Writing = palabras de la unidad, el texto modelo de escritura y una redacción corregida por la IA · Speaking = Eli y Joe */
  var GEN = {
    l: {
      1: function (u) { var g = pick(u.gaps); if (!g) return null; var o = opts3(g.ans, u.gaps.map(function (x) { return x.ans; })); if (!o) return null;
        return { t: 'mc', u: u.n, prompt: 'Listen to the sentence. Which word is missing?', audio: g.full, text: g.line, opts: o, ok: g.ans }; },
      2: function (u) { var w = pick(u.wb); if (!w) return GEN.l[3](u); var q = pick(w.qs); if (!q) return null;
        return { t: 'mc', u: u.n, prompt: 'Listen to the conversation. Then answer.', dialog: w.lines, text: q.q, opts: q.o.slice(), ok: q.o[q.c] }; },
      3: function (u) {
        var who = u.dlg.map(function (l) { return l[0]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
        var l = pick(u.dlg.filter(function (x) { return x[1].split(' ').length >= 4; }));
        if (!l || who.length < 2) return GEN.l[2](u);
        var o = who.length >= 3 ? shuffle([l[0]].concat(shuffle(who.filter(function (x) { return x !== l[0]; })).slice(0, 2))) : who.slice();
        return { t: 'mc', u: u.n, prompt: 'Listen to the conversation. Who says this sentence?', dialog: u.dlg, text: '“' + l[1] + '”', opts: o, ok: l[0] }; }
    },
    r: {
      1: function (u) { var t = pick((u.tf || []).filter(function (x) { return /^[A-Z0-9¿“"]/.test(x[0]); })); if (!t) return GEN.r[2](u); return { t: 'mc', u: u.n, prompt: 'Read the text. True or false?', read: u.paras, rt: u.rt, text: t[0], opts: ['True', 'False'], ok: t[1] ? 'True' : 'False', fixed: 1 }; },
      2: function (u) { var q = pick(u.qa); if (!q) return GEN.r[1](u); var o = qaOpts(q, allAnswers('qa'), bankQA()); if (!o) return GEN.r[1](u);
        return { t: 'mc', u: u.n, prompt: 'Read the text. Choose the best answer.', read: u.paras, rt: u.rt, text: q[0], opts: o, ok: q[1] }; },
      3: function (u) { var q = pick(u.qa); if (!q) return GEN.r[1](u); var o = qaOpts(q, u.qa, allAnswers('qa')); if (!o) return GEN.r[1](u);
        return { t: 'mc', u: u.n, prompt: 'Read the text carefully. Choose the best answer.', read: u.paras, rt: u.rt, text: q[0], opts: o, ok: q[1] }; }
    },
    w: {
      1: function (u) {
        var w = pick((u.words || []).filter(function (x) { return /^[A-Za-z]{4,10}$/.test(x); })); if (!w) return GEN.w[2](u);
        return { t: 'spell', u: u.n, prompt: 'Unscramble the letters to write a word from this unit.', word: w.toLowerCase() }; },
      2: function (u) { var s = pick(u.wsents && u.wsents.length ? u.wsents : u.sents); if (!s) return null; return { t: 'order', u: u.n, prompt: 'Put the words in order to write the sentence.', sentence: s }; },
      3: function (u) { if (!u.wtask) return null; return { t: 'free', u: u.n, prompt: u.wtask, cells: u.wcells, words: u.words.length ? u.words : modelWords(u.wmodel), min: /junior-a1|teen-a1|junior-a2/.test(CFG.book) ? 25 : 40 }; }
    },
    s: {
      1: function () { return null; }, 2: function () { return null; }, 3: function () { return null; }
    }
  };
  function modelWords(t) {
    var stop = /^(about|after|again|always|because|before|could|every|favorite|great|there|their|these|thing|think|would|where|which|while|with|really|people|other|first)$/;
    var seen = {}; return (String(t).toLowerCase().match(/[a-z]{5,}/g) || []).filter(function (w) { if (stop.test(w) || seen[w]) return false; seen[w] = 1; return true; }).slice(0, 12);
  }
  function pick(a) { return a && a.length ? a[rnd(a.length)] : null; }
  function nextItem(sk) {
    if (sk === 'w' && ST.qi === CFG.per - 1 && !ST.freeDone) {
      var uf = shuffle(units().filter(function (u) { return u.wtask; }))[0], itf = uf && GEN.w[3](uf);
      if (itf) { ST.freeDone = 1; itf.lv = 3; itf.sk = 'w'; return itf; }
    }
    var lv = ST.level[sk], order = [lv, lv - 1, lv + 1, lv - 2, lv + 2].filter(function (x) { return x >= 1 && x <= 3; }), us = units();
    for (var tries = 0; tries < 40; tries++) {
      var L = order[Math.min(order.length - 1, Math.floor(tries / 12))], u = pick(us), it = GEN[sk][L](u);
      if (!it) continue;
      if (it.t === 'free') { if (ST.freeDone || ST.qi < CFG.per - 1) continue; ST.freeDone = 1; }
      var key = sk + '|' + (it.text || it.sentence || it.audio || it.prompt);
      if (ST.seen[key] && tries < 35) continue;
      ST.seen[key] = 1; it.lv = L; it.sk = sk; return it;
    }
    return null;
  }

  /* ================================================================ EL EXAMEN */
  var ST = null;
  function ready() {
    var exam = CFG.mode !== 'practice';
    app.innerHTML = head(CFG.title, esc(BOOKS[CFG.book]) + ' · Units ' + CFG.from + '–' + CFG.to + ' · ' + esc(WHO.code)) +
      '<main class="wrap"><section class="card"><h2>📝 Before you start</h2><ul class="rules">' +
      '<li>4 parts: 👂 Listening · 📖 Reading · ✍️ Writing · 🗣️ Speaking. Each part is 25 points.</li>' +
      '<li>' + CFG.per + ' questions in each part. The questions are different for each student.</li>' +
      (exam ? '<li>⏱ ' + CFG.min + ' minutes in total (' + Math.round(CFG.min / 4 * 10) / 10 + ' minutes for each part).</li><li>🖥️ The exam opens in full screen. Copy and paste are off.</li><li>⚠️ If you leave the page, it is recorded for your teacher.</li>' : '<li>🎈 Practice mode: no timer.</li>') +
      '<li>🎧 Use headphones if you can. For Speaking, allow the microphone.</li></ul>' +
      (!SR ? '<p class="warn">This browser cannot use the microphone. Use Chrome or Edge for the Speaking part.</p>' : '') +
      '<button class="btn big" id="go">Start the exam ▶</button></section></main>';
    $('#go').onclick = function () {
      var L0 = 2;
      ST = { si: 0, qi: 0, level: { l: L0, r: L0, w: L0, s: L0 }, seen: {}, log: [], texts: [], wrong: [], leaves: [], t0: Date.now(), timer: null, left: 0, exam: exam, noMic: !SR };
      /* pedimos el micrófono ANTES de empezar, para que el permiso no interrumpa el examen después */
      /* la pantalla completa se pide en el mismo clic (Chrome la bloquea si se pide después) */
      if (exam) { try { var de0 = document.documentElement; var fp = (de0.requestFullscreen || de0.webkitRequestFullscreen || function () {}).call(de0); if (fp && fp.catch) fp.catch(function () {}); } catch (e) {} }
      var mic = navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) { st.getTracks().forEach(function (t) { t.stop(); }); }).catch(function () {}) : Promise.resolve();
      $('#go').disabled = true; $('#go').textContent = '🎤 Allow the microphone…';
      mic.then(function () {
        if (exam) secureOn();
        intro();
      });
    };
  }
  function runHead() {
    var s = SK[ST.si];
    return '<header class="top slim"><div class="wrap"><div class="bar"><b>' + esc(CFG.title) + '</b> · ' + (WHO.name ? esc(WHO.name) + ' · ' : '') + esc(WHO.code) + '</div>' +
      '<div class="steps">' + SK.map(function (x, i) { return '<span class="' + (i < ST.si ? 'done' : i === ST.si ? 'on' : '') + '">' + x[1] + ' ' + x[2] + '</span>'; }).join('') + '</div>' +
      '<div class="prog"><span>' + s[2] + ' · ' + Math.min(ST.qi + 1, CFG.per) + ' / ' + CFG.per + '</span><span id="tm" class="tm"></span><button class="fin" type="button" id="fin">🏁 Finish</button></div></div></header>';
  }
  function intro() {
    stopTimer(); var s = SK[ST.si];
    app.innerHTML = runHead() + '<main class="wrap"><section class="card sect"><div class="bigi">' + s[1] + '</div><h2>' + s[2] + '</h2><p class="hint">' + CFG.per + ' questions' + (ST.exam ? ' · ⏱ ' + Math.round(CFG.min / 4 * 10) / 10 + ' minutes' : '') + '</p>' +
      (s[0] === 's' ? '<p class="hint">🗣️ You will talk with <b>Eli and Joe</b>. They ask you questions and you answer with your voice. Speak in full sentences!</p>' + (!SR ? '<p class="warn">This browser cannot use the microphone, so you will type your answers. Your teacher will see it. Chrome or Edge is better.</p>' : '') : '') +
      '<button class="btn" id="go">Start ▶</button>' +
      (s[0] === 's' ? '<p style="margin-top:14px"><button class="btn ghost" type="button" id="nosp">🏁 Finish without Speaking</button></p><p class="hint">Your score will be from Listening, Reading and Writing. Your teacher will grade Speaking.</p>' : '') +
      '</section></main>';
    if ($('#nosp')) $('#nosp').onclick = function () { finish(); };
    $('#go').onclick = function () { ST.qi = 0; if (s[0] === 's') return eliSpeaking(); if (ST.exam) startTimer(Math.round(CFG.min * 60 / 4)); ask(); };
  }
  function ask() {
    var s = SK[ST.si];
    if (ST.qi >= CFG.per) { ST.si++; if (ST.si >= SK.length) return finish(); return intro(); }
    var it = nextItem(s[0]);
    if (!it) { ST.qi = CFG.per; return ask(); }
    ST.cur = it; ST.answered = false;
    app.innerHTML = runHead() + '<main class="wrap"><section class="card q"><p class="qp">' + esc(it.prompt) + '</p><div id="qb"></div><div class="qfeed" id="qf"></div><div class="qnext"><button class="btn" id="qn2" hidden>Next ▶</button></div></section></main>';
    if (ST.exam) tick();
    R[it.t](it, $('#qb'));
  }
  function done(frac, extra) {
    if (ST.answered) return; ST.answered = true;
    var it = ST.cur; frac = Math.max(0, Math.min(1, frac));
    ST.log.push({ sk: it.sk, lv: it.lv, u: it.u, f: frac });
    /* respuestas incorrectas para la maestra: pregunta, lo que contestó y lo correcto */
    if (frac < 1 && ST.ans && ST.wrong.length < 40) ST.wrong.push({ k: it.sk, q: String(it.text || it.prompt || '').slice(0, 200), a: String(ST.ans.a || '—').slice(0, 160), c: String(ST.ans.c || '').slice(0, 160) });
    ST.ans = null;
    ST.level[it.sk] = Math.max(1, Math.min(3, ST.level[it.sk] + (frac >= 0.75 ? 1 : frac < 0.5 ? -1 : 0)));
    ST.qi++;
    if (!ST.exam) { $('#qf').innerHTML = (frac >= 0.75 ? '✅ <b>Great!</b>' : frac >= 0.5 ? '🙂 <b>Almost!</b>' : '💪 <b>Not yet.</b>') + (extra ? ' ' + extra : ''); $('#qn2').hidden = false; $('#qn2').onclick = ask; }
    else setTimeout(ask, 300);
  }
  function playBtn(label) { return '<button class="btn play" type="button" id="pl">🔊 ' + label + '</button>' + (ST.exam ? ' <small class="muted" id="plc">You can listen 2 times.</small>' : ''); }
  function bindPlay(fn) {
    var n = 0, b = $('#pl'); if (!b) return;
    /* la reproducción automática NO cuenta: el estudiante siempre tiene sus 2 veces con el botón */
    b.onclick = function (e) { if (ST.exam && n >= 2) return; if (e && e.isTrusted) n++; fn(); if (ST.exam && n >= 2) { b.disabled = true; $('#plc').textContent = 'No more listening.'; } };
    setTimeout(function () { b.click(); }, 350);
  }
  var R = {
    mc: function (it, box) {
      var o = it.opts.slice();
      box.innerHTML = (it.audio || it.dialog ? '<p>' + playBtn(it.dialog ? 'Listen to the conversation' : 'Listen') + '</p>' : '') +
        (it.read ? '<div class="qread">' + (it.rt ? '<b>' + esc(it.rt) + '</b><br>' : '') + it.read.map(esc).join('<br>') + '</div>' : '') +
        (it.readDlg ? '<div class="qread">' + it.readDlg.map(function (l) { return '<b>' + esc(l[0]) + ':</b> ' + esc(l[1]); }).join('<br>') + '</div>' : '') +
        '<p class="qtext">' + esc(it.text) + '</p><div class="qopts' + (o.length === 2 ? ' two' : '') + '">' +
        o.map(function (x, k) { return '<button type="button" class="qo" data-k="' + k + '"><span class="L">' + 'ABC'[k] + '</span>' + esc(x) + '</button>'; }).join('') + '</div>';
      if (it.audio) bindPlay(function () { speak(it.audio); });
      if (it.dialog) bindPlay(function () { speakDialogue(it.dialog); });
      $$('.qo', box).forEach(function (b) {
        b.onclick = function () {
          if (ST.answered) return; var ok = o[+b.getAttribute('data-k')] === it.ok;
          if (!ST.exam) { b.classList.add(ok ? 'ok' : 'bad'); if (!ok) $$('.qo', box).forEach(function (x) { if (o[+x.getAttribute('data-k')] === it.ok) x.classList.add('ok'); }); }
          else b.classList.add('sel');
          ST.ans = { a: o[+b.getAttribute('data-k')], c: it.ok }; if (S) S.cancel(); done(ok ? 1 : 0);
        };
      });
    },
    type: function (it, box) {
      box.innerHTML = '<p class="qtext">' + esc(it.text).replace('___', '<span class="blank">___</span>') + '</p><p class="hint">Clue: <b>' + esc(it.hint) + '</b></p>' +
        '<form class="row" id="tf"><input id="ti" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer"><button class="btn" type="submit">✔ Check</button></form>';
      $('#ti').focus();
      $('#tf').onsubmit = function (e) {
        e.preventDefault(); if (ST.answered) return;
        var a = norm($('#ti').value), w = norm(it.ok), ok = a === w || expand(a) === expand(w);
        ST.ans = { a: $('#ti').value, c: it.ok }; $('#ti').disabled = true; $('#ti').classList.add(ST.exam ? 'sel' : ok ? 'ok' : 'bad');
        done(ok ? 1 : 0, ok ? '' : 'Answer: <b>' + esc(it.ok) + '</b>');
      };
    },
    order: function (it, box) {
      var toks = it.sentence.split(' '), bank, line = [];
      do { bank = shuffle(toks.map(function (_, i) { return i; })); } while (toks.length > 1 && bank.every(function (v, i) { return v === i; }));
      (function draw() {
        box.innerHTML = '<div class="oline">' + (line.map(function (i, j) { return '<button type="button" class="tile in" data-j="' + j + '">' + esc(toks[i]) + '</button>'; }).join('') || '<span class="ohint">…</span>') + '</div>' +
          '<div class="obank">' + bank.map(function (i) { return '<button type="button" class="tile" data-i="' + i + '" ' + (line.indexOf(i) >= 0 ? 'disabled' : '') + '>' + esc(toks[i]) + '</button>'; }).join('') + '</div>' +
          '<button class="btn" type="button" id="ov">✔ Check</button>';
        $$('.obank .tile', box).forEach(function (b) { b.onclick = function () { if (!ST.answered) { line.push(+b.getAttribute('data-i')); draw(); } }; });
        $$('.oline .tile', box).forEach(function (b) { b.onclick = function () { if (!ST.answered) { line.splice(+b.getAttribute('data-j'), 1); draw(); } }; });
        $('#ov').onclick = function () {
          if (ST.answered) return; var got = line.map(function (i) { return toks[i]; }), right = 0;
          got.forEach(function (w, k) { if (w === toks[k]) right++; }); ST.ans = { a: got.join(' '), c: it.sentence };
          done(got.join(' ') === it.sentence ? 1 : right / toks.length >= 0.6 ? 0.5 : 0, '<br>“' + esc(it.sentence) + '”');
        };
      })();
    },
    free: function (it, box) {
      box.innerHTML = (it.cells.length ? '<ul class="cells">' + it.cells.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="hint">Write at least <b>' + it.min + ' words</b>. Your teacher will read it.</p><textarea id="ft" rows="7" autocapitalize="sentences" aria-label="Your text"></textarea><div class="row"><span id="wc" class="muted">0 words</span><button class="btn" type="button" id="fv">✔ Send</button></div>';
      var ta = $('#ft');
      ta.oninput = function () { $('#wc').textContent = count(ta.value) + ' words'; };
      $('#fv').onclick = function () {
        if (ST.answered) return; var t = ta.value.trim(), n = count(t);
        if (n < 3 && !confirm('Your text is very short. Send it anyway?')) return;
        var used = (it.words || []).filter(function (w) { return w && new RegExp('\\b' + norm(w).replace(/[^a-z' ]/g, '') + '\\b').test(norm(t)); }).length;
        var guess = (n >= it.min ? 0.6 : n >= it.min / 2 ? 0.3 : 0) + (used >= 2 || (!it.words.length && n >= it.min) ? 0.4 : used === 1 ? 0.2 : 0);
        ta.disabled = true; $('#fv').disabled = true; $('#wc').textContent = 'Checking your text…';
        gradeWriting(it, t).then(function (g) {
          ST.texts.push({ k: 'w', q: it.prompt, a: t.slice(0, 600) + (g ? '\n[IA: tarea ' + g.task + '/5 · gramática ' + g.grammar + '/5 · vocabulario ' + g.vocabulary + '/5. ' + g.note + ']' : '') });
          done(g ? (g.task + g.grammar + g.vocabulary) / 15 : guess, 'Your teacher will read your text.');
        });
      };
    },
    spell: function (it, box) {
      var letters = it.word.split(''), tiles, line = [];
      do { tiles = shuffle(letters); } while (tiles.join('') === it.word && letters.length > 1);
      (function draw() {
        box.innerHTML = '<div class="oline">' + (line.map(function (i, j) { return '<button type="button" class="tile in" data-j="' + j + '">' + esc(tiles[i]) + '</button>'; }).join('') || '<span class="ohint">…</span>') + '</div>' +
          '<div class="obank">' + tiles.map(function (c, i) { return '<button type="button" class="tile" data-i="' + i + '" ' + (line.indexOf(i) >= 0 ? 'disabled' : '') + '>' + esc(c) + '</button>'; }).join('') + '</div>' +
          '<button class="btn" type="button" id="ov">✔ Check</button>';
        $$('.obank .tile', box).forEach(function (b) { b.onclick = function () { if (!ST.answered) { line.push(+b.getAttribute('data-i')); draw(); } }; });
        $$('.oline .tile', box).forEach(function (b) { b.onclick = function () { if (!ST.answered) { line.splice(+b.getAttribute('data-j'), 1); draw(); } }; });
        $('#ov').onclick = function () { if (ST.answered) return; var ok = line.map(function (i) { return tiles[i]; }).join('') === it.word; ST.ans = { a: line.map(function (i) { return tiles[i]; }).join(''), c: it.word }; done(ok ? 1 : 0, ok ? '' : 'The word is <b>' + esc(it.word) + '</b>.'); };
      })();
    },
    say: function (it, box) { speech(it, box, false); },
    talk: function (it, box) { speech(it, box, true); }
  };
  /* La IA del puente corrige la redacción (tarea, gramática y vocabulario, 0–5 cada uno) */
  function gradeWriting(it, text) {
    if (count(text) < 3) return Promise.resolve({ task: 0, grammar: 0, vocabulary: 0, note: 'Texto vacío o muy corto.' });
    var msg = 'You are an English writing examiner for ' + (/^junior/.test(CFG.book) ? 'children 8–11' : 'teenagers 12–16') + ', level ' + CFG.book.slice(-2).toUpperCase() + '.\nTask: ' + it.prompt + (it.cells.length ? ' (' + it.cells.join('; ') + ')' : '') + '. Expected length: about ' + it.min + ' words.\n' +
      'Grade this student text. Give each criterion 0–5 for this level: task (did the student do what the task asks, with enough content), grammar (accuracy), vocabulary (range and correct words for the topic). If the text is not in English or is off-topic, give low marks.\n' +
      'Reply ONLY with JSON: {"task":n,"grammar":n,"vocabulary":n,"note":"one sentence for the teacher in Spanish"}\n\nSTUDENT TEXT:\n' + text.slice(0, 1500);
    return api({ code: WHO.code, messages: [{ role: 'user', content: msg }] }).then(function (j) {
      var m = String(j.text || '').match(/\{[\s\S]*\}/); if (!m) return null; var g = JSON.parse(m[0]);
      ['task', 'grammar', 'vocabulary'].forEach(function (k) { g[k] = Math.max(0, Math.min(5, Math.round(Number(g[k]) * 2) / 2 || 0)); });
      g.note = String(g.note || '').slice(0, 200); return g;
    }).catch(function () { return null; });
  }
  function count(t) { return (String(t).trim().match(/[A-Za-zÀ-ÿ’']+/g) || []).length; }
  function expand(s) { return s.replace(/\bi'm\b/g, 'i am').replace(/'re\b/g, ' are').replace(/'s\b/g, ' is').replace(/n't\b/g, ' not').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would').replace(/'ve\b/g, ' have'); }
  function speech(it, box, open) {
    box.innerHTML = (it.audio ? '<p>' + playBtn('Listen') + '</p>' : '') + (it.text ? '<p class="qtext">' + esc(it.text) + '</p>' : '') +
      '<div class="micbox"><button class="btn mic2" type="button" id="mk">🎤 Speak</button><div class="heard" id="hd"></div><button class="btn ghost" type="button" id="skip" hidden>Next ▶</button></div>';
    if (it.audio) bindPlay(function () { speak(it.audio); });
    var tries = 0;
    $('#mk').onclick = listen;
    function listen() {
      if (ST.answered) return; if (S) S.cancel();
      var r = new SR(), b = $('#mk'); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3; r.continuous = !!open;
      var said = [], stopT = null;
      b.textContent = '⏺ Listening… (tap to stop)'; $('#hd').textContent = '';
      b.onclick = function () { try { r.stop(); } catch (e) {} };
      r.onresult = function (e) {
        for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) said.push(e.results[i][0].transcript);
        clearTimeout(stopT); stopT = setTimeout(function () { try { r.stop(); } catch (x) {} }, open ? 3500 : 1500);
      };
      r.onerror = function () { $('#hd').textContent = 'Allow the microphone and try again.'; };
      r.onend = function () {
        clearTimeout(stopT); b.textContent = '🎤 Speak'; b.onclick = listen;
        var t = said.join(' ').trim(); tries++;
        if (!t) { $('#hd').textContent = 'I did not hear you. Try again.'; if (tries >= 2) { $('#skip').hidden = false; $('#skip').onclick = function () { ST.texts.push({ k: 's', q: it.text || it.target, a: '(nothing heard)' }); done(0); }; } return; }
        $('#hd').textContent = '“' + t + '”';
        var f;
        if (open) { var n = count(t); f = n >= 12 ? 1 : n >= 6 ? 0.75 : n >= 3 ? 0.5 : 0.25; ST.texts.push({ k: 's', q: it.text, a: t.slice(0, 500) }); }
        else { var want = norm(it.target).split(' ').filter(Boolean), got = norm(t).split(' '), hit = want.filter(function (w) { return got.indexOf(w) >= 0 || got.indexOf(w.replace(/'s$/, '')) >= 0; }).length, r2 = want.length ? hit / want.length : 0; f = r2 >= 0.85 ? 1 : r2 >= 0.6 ? 0.75 : r2 >= 0.35 ? 0.5 : 0.25; }
        done(f, open ? '' : '“' + esc(it.target) + '”');
      };
      try { r.start(); } catch (e) {}
    }
  }

  /* ---------- Speaking con Eli y Joe (IA del puente de Sunny) ---------- */
  function eliSpeaking() {
    stopTimer();
    var us = units(), qs = [], words = [];
    us.forEach(function (u) { u.talk.forEach(function (t) { qs.push(t); }); (u.words || []).forEach(function (w) { words.push(w); }); });
    var junior = /^junior/.test(CFG.book), lvl = CFG.book.slice(-2).toUpperCase();
    app.innerHTML = runHead().replace(/<span id="tm" class="tm"><\/span>/, '') + '<main class="wrap"><section class="card"><div id="eli"></div><p style="text-align:center;margin-top:12px"><button class="btn ghost" type="button" id="nosp">🏁 Finish without Speaking</button></p></section></main>';
    $('#nosp').onclick = function () { finish(); };
    window.EliTalk.mount($('#eli'), {
      lang: 'en', level: lvl, age: junior ? 'children 8–11 years old' : 'teenagers 12–16 years old', topic: us.map(function (u) { return u.t; }).join(', '),
      words: shuffle(words).slice(0, 30), questions: shuffle(qs).slice(0, 12), turns: Math.max(3, CFG.per), mode: ST.exam ? 'exam' : 'practice', code: WHO.code
    }).then(function (res) {
      if (ST.finished) return;
      ST.eli = res;
      us.forEach(function (u) { ST.log.push({ sk: 's', lv: 3, u: u.n, f: res.score / 25, eli: 1 }); });
      ST.si++; if (ST.si >= SK.length) finish(); else intro();
    });
  }

  /* ---------- tiempo ---------- */
  function startTimer(sec) { stopTimer(); ST.left = sec; ST.timer = setInterval(function () { ST.left--; tick(); if (ST.left <= 0) { stopTimer(); timeUp(); } }, 1000); }
  function stopTimer() { if (ST && ST.timer) { clearInterval(ST.timer); ST.timer = null; } }
  function tick() { var t = $('#tm'); if (t && ST.timer) { var m = Math.floor(ST.left / 60), s = ST.left % 60; t.textContent = '⏱ ' + m + ':' + (s < 10 ? '0' : '') + s; t.classList.toggle('low', ST.left <= 30); } }
  function timeUp() {
    if (ST.finished) return;
    var s = SK[ST.si][0]; if (S) S.cancel();
    while (ST.qi < CFG.per) { ST.log.push({ sk: s, lv: ST.level[s], u: 0, f: 0, time: 1 }); ST.qi++; }
    ST.si++; if (ST.si >= SK.length) finish(); else intro();
  }

  /* ---------- seguridad del modo examen ---------- */
  var sec = null, paused = null;
  function secureOn() {
    document.body.classList.add('exam');
    var wm = document.createElement('div'); wm.className = 'wm'; wm.setAttribute('aria-hidden', 'true');
    wm.innerHTML = new Array(40).join('<span>' + esc(WHO.code) + ' · Hadash Academy</span>'); document.body.appendChild(wm);
    function block(e) { if (e.target && /TEXTAREA|INPUT/.test(e.target.tagName) && e.type === 'contextmenu') return; e.preventDefault(); tip('Copy and paste are off during the exam.'); }
    function keys(e) { if ((e.ctrlKey || e.metaKey) && /^[cvxpsa]$/i.test(e.key)) { e.preventDefault(); tip('That key is off during the exam.'); } }
    function away() { if (!ST || ST.finished) return; ST.leaves.push(new Date().toISOString().slice(11, 19)); if (ST.timer) { paused = ST.left; stopTimer(); } showAway(); }
    function vis() { if (document.hidden) away(); }
    function fs() { if (!(document.fullscreenElement || document.webkitFullscreenElement) && ST && !ST.finished) away(); }
    sec = { block: block, keys: keys, vis: vis, fs: fs, blur: away };
    ['copy', 'cut', 'paste', 'contextmenu', 'drop'].forEach(function (ev) { document.addEventListener(ev, block); });
    document.addEventListener('keydown', keys); document.addEventListener('visibilitychange', vis);
    document.addEventListener('fullscreenchange', fs); document.addEventListener('webkitfullscreenchange', fs);
  }
  function secureOff() {
    document.body.classList.remove('exam'); var wm = $('.wm'); if (wm) wm.remove(); if (!sec) return;
    ['copy', 'cut', 'paste', 'contextmenu', 'drop'].forEach(function (ev) { document.removeEventListener(ev, sec.block); });
    document.removeEventListener('keydown', sec.keys); document.removeEventListener('visibilitychange', sec.vis);
    document.removeEventListener('fullscreenchange', sec.fs); document.removeEventListener('webkitfullscreenchange', sec.fs);
    sec = null; try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  }
  function showAway() {
    if ($('.away')) return;
    var d = document.createElement('div'); d.className = 'away';
    d.innerHTML = '<div><b>⚠️ You left the exam.</b><p>This was recorded for your teacher (' + ST.leaves.length + ').</p><button class="btn" type="button">Back to the exam</button></div>';
    document.body.appendChild(d);
    $('button', d).onclick = function () { d.remove(); try { var de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || function () {}).call(de); } catch (e) {} if (paused !== null) { startTimer(paused); paused = null; } };
  }
  /* ---------- botón Finalizar: termina el examen cuando quiera y manda lo que lleva ---------- */
  document.addEventListener('click', function (e) {
    if (!e.target || e.target.id !== 'fin' || !ST || ST.finished || $('.away')) return;
    var d = document.createElement('div'); d.className = 'away';
    d.innerHTML = '<div><b>🏁 Finish the exam?</b><p>' + (SK[ST.si][0] === 's' ? 'Your score will be from Listening, Reading and Writing. Your teacher will grade Speaking.' : 'Your answers so far will be sent to your teacher. Questions you did not answer get 0 points.') + '</p>' +
      '<div class="row" style="justify-content:center;gap:10px"><button class="btn ghost" type="button" id="fno">↩ Keep going</button><button class="btn" type="button" id="fyes">🏁 Finish now</button></div></div>';
    document.body.appendChild(d);
    $('#fno', d).onclick = function () { d.remove(); };
    $('#fyes', d).onclick = function () { d.remove(); finish(); };
  });
  function tip(t) { var w = $('.tip') || document.createElement('div'); w.className = 'tip'; w.textContent = t; document.body.appendChild(w); clearTimeout(w._t); w._t = setTimeout(function () { w.remove(); }, 1800); }

  /* ---------- resultado ---------- */
  function us0() { return units(); }
  function finish() {
    stopTimer(); ST.finished = true; secureOff(); if (S) S.cancel();
    var sc = {}, review = {}, evaluated = 0, sum = 0;
    SK.forEach(function (s) {
      var items = ST.log.filter(function (l) { return l.sk === s[0]; });
      if (s[0] === 's' && !ST.eli) { sc.s = null; return; }
      if (s[0] === 's' && ST.eli) { sc.s = ST.eli.score; if (ST.eli.score < 12.5) us0().forEach(function (u) { review[u.n] = (review[u.n] || 0) + 1; }); evaluated++; sum += sc.s; return; }
      var got = 0; items.forEach(function (l) { got += l.f * l.lv; if (l.f < 0.75 && l.u) review[l.u] = (review[l.u] || 0) + 1; });
      sc[s[0]] = Math.round(25 * got / (CFG.per * 3) * 2) / 2; evaluated++; sum += sc[s[0]];
    });
    var total = evaluated ? Math.round(sum * 100 / (25 * evaluated)) : 0;
    var rev = Object.keys(review).sort(function (a, b) { return review[b] - review[a]; }).map(Number).slice(0, 6);
    var res = { id: Date.now().toString(36) + rnd(1e4).toString(36), exam: CFG.id, title: CFG.title, book: CFG.book, code: WHO.code, name: WHO.name || '', date: new Date().toISOString(), l: sc.l, r: sc.r, w: sc.w, s: sc.s, total: total, review: rev, wrong: ST.wrong, leaves: ST.leaves.length, leaveTimes: ST.leaves.slice(0, 20), mins: Math.round((Date.now() - ST.t0) / 60000), mode: ST.exam ? 'exam' : 'practice', noMic: !!(ST.eli && ST.eli.typed), texts: ST.texts.slice(0, 6),
      crit: ST.eli ? ST.eli.crit : null, note: ST.eli ? ST.eli.teacher : '', conv: ST.eli ? ST.eli.conv.slice(0, 30).map(function (c) { return { who: c.who, t: String(c.t).slice(0, 300) }; }) : [] };
    var pend = store('el-exam-pending') || []; pend.push(res); store('el-exam-pending', pend.slice(-30));
    app.innerHTML = head('Your result', esc(CFG.title)) +
      '<main class="wrap"><section class="card res"><div class="big ' + (total >= 70 ? 'pass' : total >= 50 ? 'almost' : 'more') + '">' + total + '<small>/ 100</small></div>' +
      '<h2 style="text-align:center">' + (total >= 85 ? '🌟 Excellent!' : total >= 70 ? '👏 Very good!' : total >= 50 ? '🙂 Good work!' : '💪 Keep practicing!') + '</h2>' +
      '<div class="bars">' + SK.map(function (s) { var v = sc[s[0]]; return '<div class="barrow"><span>' + s[1] + ' ' + s[2] + '</span><span class="barbg"><span class="barfg' + (v !== null && v < 12.5 ? ' low' : '') + '" style="width:' + ((v || 0) * 4) + '%"></span></span><b>' + (v === null ? (s[0] === 's' ? 'Your teacher' : '—') : v + ' / 25') + '</b></div>'; }).join('') + '</div>' +
      (rev.length ? '<p class="hint">📚 Review: ' + rev.map(function (n) { var u = BANK.units.filter(function (x) { return x.n === n; })[0]; return 'Unit ' + n + (u ? ' · ' + esc(u.t) : ''); }).join(' · ') + '</p>' : '') +
      '<p class="hint">Your writing and speaking answers will be checked by your teacher, so your final grade can change.</p>' +
      '<p class="hint" id="sent">Sending to your teacher…</p></section></main>';
    sendPending(function (ok) { var s = $('#sent'); if (s) s.innerHTML = ok ? '✅ Your result was sent to your teacher. You can close this page.' : '💾 Saved on this device. Open this link again with internet and it will be sent.'; });
  }
  function sendPending(cb) {
    var pend = store('el-exam-pending') || [], code = store('hadash-sunny-code'), ok = 0, left = [];
    if (!pend.length) { if (cb) cb(0); return; }
    Promise.all(pend.map(function (r) {
      if (r.code !== code) { left.push(r); return null; }
      return api({ code: r.code, action: 'exam_save', result: r }).then(function (j) { if (j._status === 200 && j.ok) ok++; else left.push(r); }).catch(function () { left.push(r); });
    })).then(function () { store('el-exam-pending', left); if (cb) cb(ok); });
  }

  start();
})();
