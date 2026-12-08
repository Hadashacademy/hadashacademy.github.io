/* Simulador DELF Prim A1.1 · French Lab · Hadash Academy
   Estructura oficial (France Éducation International): 4 pruebas de 25 puntos cada una
   (Compréhension de l'oral, Compréhension des écrits, Production écrite, Production orale).
   Aprobado orientativo: 50/100 y mínimo 5/25 en cada prueba. Es PRÁCTICA, no un certificado.
   Banco de preguntas generado con el vocabulario del libro (data.js) + preguntas escritas a mano.
   Adaptativo por habilidad: nivel 1-3; sube si acierta, baja si falla. */
(function () {
  'use strict';
  var D = window.FL, app = document.getElementById('app');
  var SUNNY_URL = 'https://hadash-sunny.dream-inenglish25.workers.dev/';
  var IMG = '../img/';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function frT(t) { return esc(t).replace(/\s+([!?;:])/g, ' $1'); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pickN(a, n) { return shuffle(a).slice(0, n); }
  function norm(s) { return String(s).toLowerCase().replace(/[’']/g, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ---------- voz ---------- */
  var S = window.speechSynthesis, vFR = null;
  function loadV() { var vs = (S && S.getVoices()) || []; var fr = vs.filter(function (v) { return /^fr/i.test(v.lang); }); fr.sort(function (a, b) { function sc(v) { return (/natural|neural|online|google|premium|enhanced/i.test(v.name) ? 5 : 1) + (/fr-fr/i.test(v.lang) ? .5 : 0); } return sc(b) - sc(a); }); vFR = fr[0] || null; }
  if (S) { loadV(); S.onvoiceschanged = loadV; }
  function speak(t, rate) {
    if (!S) return Promise.resolve(); S.cancel();
    return new Promise(function (res) { var u = new SpeechSynthesisUtterance(String(t).replace(/[«»“”"—_]/g, ' ')); u.lang = 'fr-FR'; if (vFR) u.voice = vFR; u.rate = rate || 0.8; u.onend = u.onerror = function () { res(); }; S.speak(u); });
  }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* ---------- imágenes ---------- */
  function pic(p, big) {
    if (!p) return '';
    if (p.img) return '<span class="dp' + (big ? ' big' : '') + '"><img src="' + IMG + p.img + '.webp" alt=""></span>';
    if (p.dot) return '<span class="dp' + (big ? ' big' : '') + '"><span class="dot" style="background:' + p.dot + '"></span></span>';
    if (p.txt) return '<span class="dp' + (big ? ' big' : '') + '"><b class="dtx">' + esc(p.txt) + '</b></span>';
    return '<span class="dp' + (big ? ' big' : '') + '"><span class="e">' + p.emo + '</span></span>';
  }
  var COLORS = { rouge: '#E53935', bleu: '#1E6FE0', jaune: '#FFD12A', vert: '#2EAD4B', orange: '#FF8A00', rose: '#FF77B7', blanc: '#FFFFFF', noir: '#222' };
  var NUMW = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12 };
  function bare(w) { return w.replace(/\s*\(.*\)/, '').split(' / ')[0].trim(); }
  function noArt(w) { return bare(w).replace(/^(les |le |la |l’|l')/, ''); }

  /* ================================================================ BANCO DE PREGUNTAS */
  /* cada ítem: {sk:'co'|'ce'|'pe'|'po', lv:1|2|3, u:unidad, t:tipo, ...} */
  var BANK = [];
  function add(o) { BANK.push(o); }
  D.units.forEach(function (u) {
    var V = u.vocab.map(function (v) { return { w: bare(v.w), en: v.en, pic: v.pic }; });
    /* niveles 1: palabra ↔ imagen */
    V.forEach(function (v, i) {
      var others = V.filter(function (x, j) { return j !== i; });
      add({ sk: 'co', lv: 1, u: u.n, t: 'pick', audio: v.w, prompt: 'Listen. Which picture is it?', opts: [v.pic].concat(pickN(others, 2).map(function (o) { return o.pic; })), ok: 0, say: v.w });
      add({ sk: 'ce', lv: 1, u: u.n, t: 'pick', text: v.w, prompt: 'Read. Which picture is it?', opts: [v.pic].concat(pickN(others, 2).map(function (o) { return o.pic; })), ok: 0, say: v.w });
      add({ sk: 'po', lv: 1, u: u.n, t: 'say', audio: v.w, show: v.pic, target: v.w, prompt: 'Listen and repeat the word.' });
      var nb = noArt(v.w);
      if (/^[a-zàâçéèêëîïôûùüœ]{3,7}$/i.test(nb)) add({ sk: 'pe', lv: 1, u: u.n, t: 'spell', show: v.pic, word: nb, prompt: 'Write the word: tap the letters.', say: v.w });
      if (/^(le |la |l’|les )/.test(v.w) && !v.pic.dot && u.n !== 6) add({ sk: 'po', lv: 3, u: u.n, t: 'say', show: v.pic, q: 'Qu’est-ce que c’est ?', keys: [norm(nb).split(' ')[0]], prompt: 'Look at the picture. Answer: “C’est…”' });
    });
    /* nivel 2: frases del libro con imagen conocida */
    var L = u.listen;
    if (!L.color && !/😋|😖/.test(L.answers)) {
      var num = {}; L.answers.split('·').forEach(function (p) { var m = p.trim().match(/^(.+?)\s*=\s*(\d)/); if (m) num[+m[2]] = m[1].trim(); });
      var lp = L.pics.map(function (p) { return { e: p.e, pic: p.pic }; });
      L.script.forEach(function (line, k) {
        var sent = line.replace(/^\d+\.\s*/, ''), want = num[k + 1], right = lp.filter(function (p) { return p.e === want; })[0]; if (!right) return;
        var others = lp.filter(function (p) { return p !== right; }).map(function (p) { return p.pic; });
        add({ sk: 'co', lv: 2, u: u.n, t: 'pick', audio: sent, prompt: 'Listen. Which picture is it?', opts: [right.pic].concat(pickN(others, 2)), ok: 0, say: sent });
        add({ sk: 'ce', lv: 2, u: u.n, t: 'pick', text: sent, prompt: 'Read. Which picture is it?', opts: [right.pic].concat(pickN(others, 2)), ok: 0, say: sent });
      });
    }
    /* frases para leer en voz alta y para ordenar */
    var sents = u.sound.sentences.slice();
    (u.reading.text.match(/[^.!?]+[.!?]/g) || []).forEach(function (x) { x = x.trim(); if (x.split(' ').length <= 7) sents.push(x); });
    u.grammar.items.forEach(function (it, i) { if (u.grammar.answers[i]) sents.push(it.replace(/_{2,}/, u.grammar.answers[i])); });
    sents.forEach(function (x) {
      var n = x.split(' ').filter(function (w) { return !/^[!?;:.,]$/.test(w); }).length;
      if (n >= 2 && n <= 7) add({ sk: 'pe', lv: 2, u: u.n, t: 'order', sentence: x, prompt: 'Put the words in order to write the sentence.' });
      add({ sk: 'po', lv: 2, u: u.n, t: 'say', text: x, target: x, prompt: 'Read the sentence out loud.' });
    });
    /* nivel 3: lectura con vrai / faux */
    u.reading.q.forEach(function (q) { add({ sk: 'ce', lv: 3, u: u.n, t: 'vf', textBlock: u.reading.text, stmt: q[0], ok: q[1] ? 0 : 1, prompt: 'Read the text. Is it true (vrai) or false (faux)?' }); });
  });
  /* números, colores y gustos (Unidades 3 y 5) */
  for (var n = 2; n <= 6; n++) {
    var ws = Object.keys(NUMW).filter(function (k) { return NUMW[k] === n && k !== 'une'; })[0];
    var near = shuffle([2, 3, 4, 5, 6].filter(function (x) { return x !== n; })).slice(0, 2);
    function balloons(k) { return { emo: new Array(k + 1).join('🎈') }; }
    add({ sk: 'co', lv: 2, u: 3, t: 'pick', audio: 'Il y a ' + ws + ' ballons.', prompt: 'Listen. How many balloons?', opts: [balloons(n), balloons(near[0]), balloons(near[1])], ok: 0, small: 1 });
    add({ sk: 'ce', lv: 2, u: 3, t: 'pick', text: 'Il y a ' + ws + ' ballons.', prompt: 'Read. How many balloons?', opts: [balloons(n), balloons(near[0]), balloons(near[1])], ok: 0, small: 1 });
  }
  [6, 7, 8, 9, 10].forEach(function (age) {
    var w = Object.keys(NUMW).filter(function (k) { return NUMW[k] === age; })[0], o = shuffle([6, 7, 8, 9, 10].filter(function (x) { return x !== age; })).slice(0, 2);
    add({ sk: 'co', lv: 2, u: 3, t: 'pick', audio: 'Bonjour ! J’ai ' + w + ' ans.', prompt: 'Listen. How old is the child?', opts: [{ txt: age }, { txt: o[0] }, { txt: o[1] }], ok: 0 });
  });
  Object.keys(COLORS).forEach(function (c) {
    var o = shuffle(Object.keys(COLORS).filter(function (x) { return x !== c; })).slice(0, 2);
    add({ sk: 'co', lv: 2, u: 3, t: 'pick', audio: 'Le ballon est ' + c + '.', prompt: 'Listen. What color is the balloon?', opts: [{ dot: COLORS[c] }, { dot: COLORS[o[0]] }, { dot: COLORS[o[1]] }], ok: 0 });
    add({ sk: 'ce', lv: 2, u: 3, t: 'pick', text: 'Le ballon est ' + c + '.', prompt: 'Read. What color is the balloon?', opts: [{ dot: COLORS[c] }, { dot: COLORS[o[0]] }, { dot: COLORS[o[1]] }], ok: 0 });
    add({ sk: 'po', lv: 3, u: 3, t: 'say', show: { dot: COLORS[c] }, q: 'C’est quelle couleur ?', keys: [c], prompt: 'Answer: “C’est…”' });
  });
  D.units[4].vocab.forEach(function (v) {
    var w = bare(v.w), like = Math.random() < .5, s = (like ? 'J’aime ' : 'Je n’aime pas ') + w + '.';
    add({ sk: 'co', lv: 2, u: 5, t: 'pick', audio: 'Eli dit : ' + s, prompt: 'Listen. Does Eli like it?', head: v.pic, opts: [{ emo: '😋' }, { emo: '😖' }], ok: like ? 0 : 1, fixed: 1 });
    add({ sk: 'ce', lv: 2, u: 5, t: 'pick', text: 'Eli : « ' + s + ' »', prompt: 'Read. Does Eli like it?', head: v.pic, opts: [{ emo: '😋' }, { emo: '😖' }], ok: like ? 0 : 1, fixed: 1 });
  });
  /* nivel 3 escrito a mano: comprensión de mensajes cortos (como en el DELF Prim) */
  var CO3 = [
    [1, 'Bonjour ! Je m’appelle Lou. Je suis la maîtresse.', 'Who is Lou?', [{ emo: '👩🏾‍🏫' }, { img: 'boyface2' }, { img: 'dog' }]],
    [1, 'Salut, Eli ! Ça va ? — Oui, ça va bien, merci !', 'How is Eli?', [{ emo: '😊' }, { emo: '😢' }, { emo: '😴' }]],
    [2, 'Voici ma famille. J’ai un frère et un chien.', 'What does the child have?', [{ emo: '👦🏽🐶' }, { emo: '👧🏽🐱' }, { emo: '👶🏽🐟' }]],
    [2, 'C’est ma grand-mère. Elle s’appelle Mamie Rose.', 'Who is it?', [{ emo: '👵🏽' }, { emo: '👴🏽' }, { emo: '👶🏽' }]],
    [3, 'C’est mon anniversaire ! J’ai sept ans. Il y a sept bougies.', 'How old is the child?', [{ txt: 7 }, { txt: 6 }, { txt: 8 }]],
    [3, 'Mon cadeau est rouge et mon ballon est vert.', 'What color is the balloon?', [{ dot: COLORS.vert }, { dot: COLORS.rouge }, { dot: COLORS.bleu }]],
    [4, 'Aïe ! J’ai mal au pied.', 'What hurts?', [{ img: 'feet' }, { img: 'hand' }, { img: 'nose' }]],
    [4, 'Jacques a dit : touche ton nez !', 'What do you touch?', [{ img: 'nose' }, { img: 'feet' }, { img: 'arm' }]],
    [5, 'Je voudrais une pomme et du lait, s’il te plaît.', 'What does the child want?', [{ emo: '🍎🥛' }, { emo: '🍌🧃' }, { emo: '🥖🧀' }]],
    [5, 'J’aime le chocolat. Je n’aime pas le fromage.', 'What does the child like?', [{ emo: '🍫' }, { emo: '🧀' }, { emo: '🥗' }]],
    [6, 'Le matin, je me lève à sept heures.', 'When does the child get up?', [{ txt: '7:00' }, { txt: '8:00' }, { txt: '9:00' }]],
    [6, 'Le soir, je lis avec maman. La nuit, je dors.', 'What does the child do at night?', [{ img: 'sleep' }, { img: 'jump' }, { img: 'rice' }]]
  ];
  CO3.forEach(function (c) { add({ sk: 'co', lv: 3, u: c[0], t: 'pick', audio: c[1], prompt: c[2], opts: c[3], ok: 0 }); });
  /* nivel 3 escrito: completar una ficha personal (Production écrite, ejercicio 1 del DELF Prim) */
  var FIELDS = {
    1: [{ fr: 'Je m’appelle ______ .', en: 'your name', chk: function (v) { return /[a-z]{2,}/i.test(v); } }, { fr: 'Bonjour, ______ !', en: 'Mama or Madame', chk: function (v) { return /^(maman|madame|monsieur|papa)/.test(norm(v)); } }],
    2: [{ fr: 'J’ai un ______ .', en: 'an animal or a brother', chk: function (v) { return /^(chien|chat|poisson|frere|bebe)$/.test(norm(v)); } }, { fr: 'Mon ______ s’appelle Noé.', en: 'brother, dad or grandpa', chk: function (v) { return /^(frere|papa|grand pere|papi)$/.test(norm(v)); } }],
    3: [{ fr: 'J’ai ______ ans.', en: 'your age', chk: function (v) { v = norm(v); return /^\d{1,2}$/.test(v) || NUMW[v] !== undefined; } }, { fr: 'Mon ballon est ______ .', en: 'a color', chk: function (v) { return Object.keys(COLORS).indexOf(norm(v)) >= 0; } }],
    4: [{ fr: 'Je touche ma ______ .', en: 'tête, main, jambe or bouche', chk: function (v) { return /^(tete|main|jambe|bouche)$/.test(norm(v)); } }, { fr: 'J’ai mal au ______ .', en: 'pied, nez, bras or genou', chk: function (v) { return /^(pied|nez|bras|genou)$/.test(norm(v)); } }],
    5: [{ fr: 'J’aime ______ .', en: 'a food you like', chk: function (v) { v = norm(v).replace(/^(le|la|les|l|du|de la)\s+/, ''); return /^(pommes?|bananes?|oranges?|fraises?|pain|fromage|sandwich|chocolat|eau|lait|jus|salade)$/.test(v); } }, { fr: 'Je voudrais ______ , s’il te plaît.', en: 'something to eat or drink', chk: function (v) { v = norm(v).replace(/^(un|une|du|de la|de l|des|le|la|les|l)\s+/, ''); return /^(pommes?|bananes?|oranges?|fraises?|pain|fromage|sandwich|chocolat|eau|lait|jus|salade)$/.test(v); } }],
    6: [{ fr: 'Le matin, je me ______ .', en: 'lève or lave', chk: function (v) { return /^(leve|lave)$/.test(norm(v)); } }, { fr: 'La nuit, je ______ .', en: 'sleep', chk: function (v) { return norm(v) === 'dors'; } }]
  };
  Object.keys(FIELDS).forEach(function (k) { add({ sk: 'pe', lv: 3, u: +k, t: 'fiche', fields: FIELDS[k], prompt: 'Complete the message. Write one word in each blank.' }); });
  /* nivel 3 oral: responder preguntas (entretien dirigé / exprimer ses goûts) */
  [[1, 'Bonjour ! Tu t’appelles comment ?', ['appelle', 'suis']], [1, 'Ça va ?', ['va', 'bien', 'oui']],
   [2, 'Tu as un frère ?', ['oui', 'non', 'frere']], [2, 'Tu as un chien ?', ['oui', 'non', 'chien']],
   [3, 'Tu as quel âge ?', ['ans', 'six', 'sept', 'huit', 'cinq', 'neuf', 'dix']],
   [4, 'Tu sautes ?', ['oui', 'non', 'saute']],
   [5, 'Tu aimes le chocolat ?', ['aime', 'oui', 'non']], [5, 'Tu voudrais du pain ?', ['voudrais', 'oui', 'non', 'merci']],
   [6, 'Le matin, tu te lèves à quelle heure ?', ['heure', 'leve', 'sept', 'six', 'huit']]
  ].forEach(function (q) { add({ sk: 'po', lv: 3, u: q[0], t: 'say', q: q[1], keys: q[2], prompt: 'Listen to the question and answer in French.' }); });

  /* ================================================================ EXAMEN */
  var SK = [
    ['co', '👂', 'Compréhension de l’oral', 'Listening'],
    ['ce', '📖', 'Compréhension des écrits', 'Reading'],
    ['pe', '✍️', 'Production écrite', 'Writing'],
    ['po', '🗣️', 'Production orale', 'Speaking']
  ];
  var TIME = { full: { co: 360, ce: 360, pe: 480, po: 360 }, unit: { co: 180, ce: 180, pe: 240, po: 180 } };
  var ST = null;   /* estado del intento */

  function device() { var d = store('hadash-device'); if (!/^[a-z0-9-]{16,64}$/i.test(d || '')) { d = crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(16) + Math.random().toString(16).slice(2) + 'abcdef0123'); store('hadash-device', d); } return d; }
  function api(body) {
    return fetch(SUNNY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ device: device() }, body)) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }

  /* ---------- pantalla 1: entrar con el código ---------- */
  function login(msg) {
    var c = store('hadash-sunny-code') || '';
    app.innerHTML = head('Simulateur DELF Prim A1.1', 'Practice test · Not an official certificate') +
      '<main class="wrap"><section class="card"><h2>🎫 Ton code <small>Student code</small></h2>' +
      (msg ? '<p class="warn">' + msg + '</p>' : '') +
      '<p class="hint">Type your Hadash Academy student code. Your score will be saved for your teacher.</p>' +
      '<form class="srow" id="lf"><input id="lc" value="' + esc(c) + '" placeholder="HADASH-…" autocomplete="off" aria-label="Student code"><button class="btn" type="submit">Entrer</button></form>' +
      '<p class="hint" style="margin-top:14px">No code? <button class="linkbtn" id="guest" type="button">Practice as a guest</button> (practice mode only; the score stays on this device).</p></section>' + about() + '</main>';
    $('#lf').onsubmit = function (e) {
      e.preventDefault(); var v = $('#lc').value.trim().toUpperCase(); if (!v) return;
      $('#lf button').disabled = true;
      api({ code: v, action: 'check' }).then(function (j) {
        if (j._status === 401) return login('That code did not work. Check it or ask your teacher.');
        if (j._status === 409) return login('This code is active on another device. Ask your teacher to release it.');
        store('hadash-sunny-code', v); menu({ code: v, verified: j._status === 200 });
      }).catch(function () { store('hadash-sunny-code', v); menu({ code: v, verified: false }); });
    };
    $('#guest').onclick = function () { menu({ code: '', guest: true }); };
    sendPending();
  }
  function about() {
    return '<section class="card about"><h2>ℹ️ About this test</h2><p>Like the real DELF Prim A1.1, it has <b>4 parts of 25 points</b>: listening, reading, writing and speaking. In the real exam you need <b>50/100</b> and at least <b>5/25</b> in each part. Each try uses different questions, and they get easier or harder as you answer.</p>' +
      '<p class="es">🇪🇸 Es un examen de práctica, no un certificado oficial. El diploma DELF Prim solo lo da un centro autorizado (por ejemplo, la Alianza Francesa).</p></section>';
  }
  function head(t, s) {
    return '<header class="top"><div class="wrap"><div class="bar"><span class="lg">🇫🇷</span>HADASH ACADEMY · FRENCH LAB<a href="../#delf">← French Lab</a></div><div class="hero"><div class="unum"><small>DELF</small><b>A1.1</b></div><div><h1>' + esc(t) + '</h1><p>' + esc(s) + '</p></div></div></div></header>';
  }

  /* ---------- pantalla 2: escoger modo y examen ---------- */
  function menu(who) {
    var mode = who.guest ? 'practice' : (store('fl-delf-mode') || 'practice');
    app.innerHTML = head('Simulateur DELF Prim A1.1', who.code ? 'Code: ' + who.code : 'Guest · practice only') +
      '<main class="wrap">' + (who.code && !who.verified ? '<p class="warn">We could not check your code right now. You can practice; your score will be sent when the internet works.</p>' : '') +
      '<section class="card"><h2>1 · Choose the mode</h2><div class="modes">' +
      '<button type="button" class="mode" data-m="practice"><span>🎈</span><b>Mode pratique</b><small>Practice: calm, like a game. No timer. You see the answer after each question.</small></button>' +
      '<button type="button" class="mode" data-m="exam" ' + (who.guest ? 'disabled' : '') + '><span>📝</span><b>Mode examen</b><small>Exam: timer for each part, full screen, no copy and paste. Leaving the page is recorded for your teacher.</small></button>' +
      '</div></section><section class="card"><h2>2 · Choose the test</h2><div class="tests">' +
      '<button type="button" class="test full" data-k="full"><b>🏅 Examen complet</b><small>4 parts · 20 questions · all units</small></button>' +
      D.units.map(function (u) { return '<button type="button" class="test" data-k="unit-' + u.n + '" style="--c:' + u.color + '"><b>Unité ' + u.n + '</b><small>' + frT(u.fr) + ' · 12 questions</small></button>'; }).join('') +
      '</div></section>' + history(who.code) + '</main>';
    function paint() { $$('.mode').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === mode); }); }
    $$('.mode').forEach(function (b) { b.onclick = function () { mode = b.getAttribute('data-m'); store('fl-delf-mode', mode); paint(); }; }); paint();
    $$('.test').forEach(function (b) { b.onclick = function () { start(who, mode, b.getAttribute('data-k')); }; });
  }
  function history(code) {
    var all = (store('fl-delf-results') || []).filter(function (r) { return (r.code || '') === (code || ''); }).slice(-6).reverse();
    if (!all.length) return '';
    return '<section class="card"><h2>📈 My last tries</h2><ul class="hist">' + all.map(function (r) {
      return '<li><span>' + esc(r.date.slice(0, 10)) + ' · ' + (r.kind === 'full' ? 'Examen complet' : 'Unité ' + r.kind.slice(5)) + ' · ' + (r.mode === 'exam' ? '📝' : '🎈') + '</span><b>' + r.total + ' / 100</b></li>';
    }).join('') + '</ul></section>';
  }

  /* ---------- el intento ---------- */
  function start(who, mode, kind) {
    var per = kind === 'full' ? 5 : 3, unit = kind === 'full' ? 0 : +kind.slice(5);
    ST = { who: who, mode: mode, kind: kind, unit: unit, per: per, si: 0, qi: 0, level: {}, used: {}, log: [], leaves: [], t0: Date.now(), timer: null, left: 0 };
    SK.forEach(function (s) { ST.level[s[0]] = mode === 'practice' ? 1 : 2; });
    if (mode === 'exam') {
      try { navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) { st.getTracks().forEach(function (t) { t.stop(); }); }).catch(function () {}); } catch (e) {}
      secureOn();
      try { var de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || function () {}).call(de); } catch (e) {}
    }
    intro();
  }
  function poolFor(sk, lv) {
    return BANK.filter(function (it, i) { it._id = i; return it.sk === sk && it.lv === lv && (!ST.unit || it.u === ST.unit) && !ST.used[i]; });
  }
  function nextItem(sk) {
    var lv = ST.level[sk], order = [lv, lv - 1, lv + 1, lv - 2, lv + 2].filter(function (x) { return x >= 1 && x <= 3; });
    for (var i = 0; i < order.length; i++) { var p = poolFor(sk, order[i]); if (p.length) { var it = p[rnd(p.length)]; ST.used[it._id] = 1; return it; } }
    return null;
  }
  function intro() {
    var s = SK[ST.si]; stopTimer();
    app.innerHTML = runHead() + '<main class="wrap"><section class="card sect"><div class="bigi">' + s[1] + '</div><h2>' + s[2] + '</h2><p class="hint">' + s[3] + ' · ' + ST.per + ' questions' + (ST.mode === 'exam' ? ' · ⏱ ' + Math.round(TIME[ST.kind === 'full' ? 'full' : 'unit'][s[0]] / 60) + ' minutes' : '') + '</p>' +
      (s[0] === 'po' && ST.who.code ? '<p class="hint">🗣️ You will talk with <b>Eli and Joe</b>! They ask questions in French and you answer with your voice.</p>' + (!SR ? '<p class="warn">This browser cannot use the microphone, so you will type your answers. Chrome or Edge is better.</p>' : '') :
       s[0] === 'po' && !SR ? '<p class="warn">This browser cannot hear the microphone. Mama will listen and give the points (✔ / ~ / ✗).</p>' : '') +
      '<button class="btn" id="go">Commencer ▶</button></section></main>';
    $('#go').onclick = function () { ST.qi = 0; if (s[0] === 'po' && ST.who.code && window.EliTalk) return eliPO(); if (ST.mode === 'exam') startTimer(TIME[ST.kind === 'full' ? 'full' : 'unit'][s[0]]); ask(); };
  }
  /* Production orale con Eli y Joe (IA): entretien dirigé, goûts y description, como el DELF Prim */
  function eliPO() {
    stopTimer();
    var us = ST.unit ? [D.units[ST.unit - 1]] : D.units, qs = ['Comment tu t’appelles ?', 'Tu as quel âge ?', 'Tu as un frère ou une sœur ?', 'Qu’est-ce que tu aimes manger ?', 'Tu n’aimes pas quoi ?', 'Décris ta famille.', 'C’est quelle couleur, ton sac ?', 'Qu’est-ce que tu fais le matin ?'], words = [];
    us.forEach(function (u) {
      u.talk.lines.forEach(function (l) { if (l[0] === 'Maman' && /\?/.test(l[1])) qs.push(l[1]); });
      (u.talk.ask || []).forEach(function (q) { qs.push(q); });
      u.vocab.forEach(function (v) { words.push(bare(v.w)); });
    });
    app.innerHTML = runHead().replace('<span id="tm" class="tm"></span>', '') + '<main class="wrap"><section class="card"><p class="hint">🗣️ Talk with <b>Eli and Joe</b> in French. Listen to their question, tap 🎤 and answer. Short sentences are perfect!</p><div id="eli"></div></section></main>';
    window.EliTalk.mount($('#eli'), {
      lang: 'fr', level: 'DELF Prim A1.1', age: 'children 6–8 years old who speak English and are beginners in French; use VERY simple French, 3 to 6 words per question',
      topic: us.map(function (u) { return u.fr + ' (' + u.en + ')'; }).join(', ') + '. Like the DELF Prim oral exam: personal questions, likes and dislikes, a simple description',
      words: words.slice(0, 40), questions: qs.slice(0, 14), turns: ST.kind === 'full' ? 5 : 4, mode: ST.mode === 'exam' ? 'exam' : 'practice', code: ST.who.code
    }).then(function (res) {
      ST.eli = res; ST.si++; if (ST.si >= SK.length) finish(); else intro();
    });
  }
  function runHead() {
    var s = SK[ST.si];
    return '<header class="top slim"><div class="wrap"><div class="bar"><span class="lg">🇫🇷</span>DELF Prim A1.1 · ' + (ST.mode === 'exam' ? '📝 Mode examen' : '🎈 Mode pratique') + (ST.who.code ? ' · ' + esc(ST.who.code) : '') + '</div>' +
      '<div class="steps">' + SK.map(function (x, i) { return '<span class="' + (i < ST.si ? 'done' : i === ST.si ? 'on' : '') + '">' + x[1] + ' ' + x[3] + '</span>'; }).join('') + '</div>' +
      '<div class="prog"><span id="qn">' + s[3] + ' · ' + Math.min(ST.qi + 1, ST.per) + ' / ' + ST.per + '</span><span id="tm" class="tm"></span></div></div></header>';
  }
  function ask() {
    var s = SK[ST.si];
    if (ST.qi >= ST.per) { ST.si++; if (ST.si >= SK.length) return finish(); return intro(); }
    var it = nextItem(s[0]);
    if (!it) { ST.qi = ST.per; return ask(); }
    ST.cur = it; ST.answered = false;
    app.innerHTML = runHead() + '<main class="wrap"><section class="card q"><p class="qp">' + esc(it.prompt) + '</p><div id="qb"></div><div class="qfeed" id="qf"></div><div class="qnext"><button class="btn" id="qn2" hidden>Suivant ▶</button></div></section></main>';
    if (ST.mode === 'exam') tick();
    RENDER[it.t](it, $('#qb'));
  }
  function done(frac, detail) {
    if (ST.answered) return; ST.answered = true;
    var it = ST.cur; frac = Math.max(0, Math.min(1, frac));
    ST.log.push({ sk: it.sk, lv: it.lv, u: it.u, f: frac, t: it.t });
    ST.level[it.sk] = Math.max(1, Math.min(3, ST.level[it.sk] + (frac >= 0.75 ? 1 : frac < 0.5 ? -1 : 0)));
    ST.qi++;
    if (ST.mode === 'practice') {
      $('#qf').innerHTML = (frac >= 0.75 ? '✅ <b>Bravo !</b>' : frac >= 0.5 ? '🙂 <b>Pas mal !</b>' : '💪 <b>Pas encore.</b>') + (detail ? ' ' + detail : '');
      speak(frac >= 0.75 ? 'Bravo !' : frac >= 0.5 ? 'Pas mal !' : 'Pas encore.');
      $('#qn2').hidden = false; $('#qn2').onclick = ask;
    } else setTimeout(ask, 350);
  }

  /* ---------- tipos de pregunta ---------- */
  function playBtn(t) { return '<button class="btn play" type="button" data-p="' + esc(t) + '">🔊 Écouter</button>'; }
  function bindPlay(box, limit) {
    var n = 0;
    $$('[data-p]', box).forEach(function (b) { b.onclick = function () { if (limit && n >= limit) { b.disabled = true; return; } n++; speak(b.getAttribute('data-p')); if (limit && n >= limit) b.textContent = '🔇 2 / 2'; }; });
  }
  var RENDER = {
    pick: function (it, box) {
      var idx = it.fixed ? it.opts.map(function (_, i) { return i; }) : shuffle(it.opts.map(function (_, i) { return i; }));
      box.innerHTML = (it.head ? '<div class="qhead">' + pic(it.head, 1) + '</div>' : '') +
        (it.audio ? '<p>' + playBtn(it.audio) + (ST.mode === 'exam' ? ' <small class="muted">You can listen 2 times.</small>' : '') + '</p>' : '') +
        (it.text ? '<p class="qtext">' + frT(it.text) + '</p>' : '') +
        '<div class="qopts' + (it.small ? ' wide' : '') + '">' + idx.map(function (i, k) { return '<button type="button" class="qo" data-i="' + i + '"><span class="L">' + 'ABC'[k] + '</span>' + pic(it.opts[i]) + '</button>'; }).join('') + '</div>';
      bindPlay(box, ST.mode === 'exam' ? 2 : 0);
      if (it.audio) setTimeout(function () { var b = $('[data-p]', box); if (b) b.click(); }, 300);
      $$('.qo', box).forEach(function (b) {
        b.onclick = function () {
          if (ST.answered) return; var ok = +b.getAttribute('data-i') === it.ok;
          if (ST.mode === 'practice') { b.classList.add(ok ? 'ok' : 'bad'); if (!ok) $$('.qo', box).forEach(function (x) { if (+x.getAttribute('data-i') === it.ok) x.classList.add('ok'); }); }
          else b.classList.add('sel');
          if (ST.mode === 'practice' && it.say) speak(it.say);
          done(ok ? 1 : 0);
        };
      });
    },
    vf: function (it, box) {
      box.innerHTML = '<div class="qread">' + frT(it.textBlock) + '</div><p class="qtext">' + frT(it.stmt) + '</p>' +
        '<div class="qopts two"><button type="button" class="qo tx" data-i="0">✔ vrai</button><button type="button" class="qo tx" data-i="1">✗ faux</button></div>';
      $$('.qo', box).forEach(function (b) { b.onclick = function () { if (ST.answered) return; var ok = +b.getAttribute('data-i') === it.ok; b.classList.add(ST.mode === 'practice' ? (ok ? 'ok' : 'bad') : 'sel'); done(ok ? 1 : 0); }; });
    },
    spell: function (it, box) {
      var letters = it.word.split(''), extra = shuffle('abcdeilmnoprstu'.split('').filter(function (c) { return letters.indexOf(c) < 0; })).slice(0, 2);
      var tiles = shuffle(letters.concat(extra)), line = [];
      function draw() {
        box.innerHTML = '<div class="qhead">' + pic(it.show, 1) + (ST.mode === 'practice' ? '<p>' + playBtn(it.say) + '</p>' : '') + '</div>' +
          '<div class="spline">' + it.word.split('').map(function (_, k) { return '<span class="sl">' + (line[k] !== undefined ? esc(tiles[line[k]]) : '') + '</span>'; }).join('') + '</div>' +
          '<div class="obank">' + tiles.map(function (c, i) { return '<button type="button" class="tile" data-i="' + i + '" ' + (line.indexOf(i) >= 0 ? 'disabled' : '') + '>' + esc(c) + '</button>'; }).join('') + '</div>' +
          '<div class="obtns"><button class="btn ghost" type="button" id="sb">⌫</button><button class="btn" type="button" id="sv">✔ Vérifier</button></div>';
        bindPlay(box);
        $$('.obank .tile', box).forEach(function (b) { b.onclick = function () { if (ST.answered || line.length >= it.word.length) return; line.push(+b.getAttribute('data-i')); draw(); }; });
        $('#sb').onclick = function () { if (!ST.answered) { line.pop(); draw(); } };
        $('#sv').onclick = function () {
          if (ST.answered) return; var w = line.map(function (i) { return tiles[i]; }).join(''), ok = 0;
          for (var k = 0; k < it.word.length; k++) if (w[k] === it.word[k]) ok++;
          done(ok / it.word.length >= 0.99 ? 1 : ok / it.word.length >= 0.7 ? 0.5 : 0, ST.mode === 'practice' ? 'The word is <b>' + esc(it.word) + '</b>.' : '');
        };
      }
      draw();
    },
    order: function (it, box) {
      var toks = []; it.sentence.split(' ').forEach(function (w) { if (/^[!?;:]$/.test(w) && toks.length) toks[toks.length - 1] += ' ' + w; else toks.push(w); });
      var want = toks.join(' '), bank, line = [];
      do { bank = shuffle(toks.map(function (_, i) { return i; })); } while (toks.length > 1 && bank.every(function (v, i) { return v === i; }));
      function draw() {
        box.innerHTML = (ST.mode === 'practice' ? '<p>' + playBtn(it.sentence) + '</p>' : '') +
          '<div class="oline">' + (line.map(function (i, j) { return '<button type="button" class="tile in" data-j="' + j + '">' + frT(toks[i]) + '</button>'; }).join('') || '<span class="ohint">…</span>') + '</div>' +
          '<div class="obank">' + bank.map(function (i) { return '<button type="button" class="tile" data-i="' + i + '" ' + (line.indexOf(i) >= 0 ? 'disabled' : '') + '>' + frT(toks[i]) + '</button>'; }).join('') + '</div>' +
          '<div class="obtns"><button class="btn" type="button" id="ov">✔ Vérifier</button></div>';
        bindPlay(box);
        $$('.obank .tile', box).forEach(function (b) { b.onclick = function () { if (!ST.answered) { line.push(+b.getAttribute('data-i')); draw(); } }; });
        $$('.oline .tile', box).forEach(function (b) { b.onclick = function () { if (!ST.answered) { line.splice(+b.getAttribute('data-j'), 1); draw(); } }; });
        $('#ov').onclick = function () {
          if (ST.answered) return; var got = line.map(function (i) { return toks[i]; }), right = 0;
          got.forEach(function (w, k) { if (w === toks[k]) right++; });
          var f = got.join(' ') === want ? 1 : right / toks.length >= 0.6 ? 0.5 : 0;
          done(f, ST.mode === 'practice' ? '<br>« ' + frT(it.sentence) + ' »' : '');
        };
      }
      draw();
    },
    fiche: function (it, box) {
      box.innerHTML = '<div class="fiche">' + it.fields.map(function (f, i) {
        var parts = f.fr.split('______');
        return '<label><span>' + frT(parts[0]) + '</span><input data-i="' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(f.en) + '"><span>' + frT(parts[1] || '') + '</span></label>';
      }).join('') + '</div><div class="obtns"><button class="btn" type="button" id="fv">✔ Vérifier</button></div>';
      $('#fv').onclick = function () {
        if (ST.answered) return; var ok = 0;
        $$('.fiche input', box).forEach(function (inp) { var good = it.fields[+inp.getAttribute('data-i')].chk(inp.value.trim()); if (good) ok++; if (ST.mode === 'practice') inp.classList.add(good ? 'ok' : 'bad'); inp.disabled = true; });
        done(ok / it.fields.length);
      };
    },
    say: function (it, box) {
      box.innerHTML = (it.show ? '<div class="qhead">' + pic(it.show, 1) + '</div>' : '') +
        (it.q ? '<p class="qtext">' + (ST.mode === 'practice' ? frT(it.q) : '') + '</p><p>' + playBtn(it.q) + '</p>' : '') +
        (it.audio ? '<p>' + playBtn(it.audio) + '</p>' : '') +
        (it.text ? '<p class="qtext">' + frT(it.text) + '</p>' + (ST.mode === 'practice' ? '<p>' + playBtn(it.text) + '</p>' : '') : '') +
        '<div class="micbox">' + (SR ? '<button class="btn mic2" type="button" id="mk">🎤 Parler</button>' : '') + '<div class="heard" id="hd"></div></div>' +
        '<div class="mama"><small>Mama can also give the points:</small><button type="button" data-m="1">✔</button><button type="button" data-m="0.5">~</button><button type="button" data-m="0">✗</button></div>';
      bindPlay(box);
      if (it.q || it.audio) setTimeout(function () { var b = $('[data-p]', box); if (b) b.click(); }, 300);
      $$('.mama [data-m]', box).forEach(function (b) { b.onclick = function () { done(+b.getAttribute('data-m')); }; });
      if (!SR) return;
      $('#mk').onclick = function () {
        if (ST.answered) return; if (S) S.cancel();
        var r = new SR(), b = $('#mk'); r.lang = 'fr-FR'; r.interimResults = false; r.maxAlternatives = 3;
        b.textContent = '⏺ …'; $('#hd').textContent = 'Je t’écoute…';
        r.onresult = function (e) {
          var alts = []; for (var i = 0; i < e.results[0].length; i++) alts.push(e.results[0][i].transcript);
          var said = alts.join(' '), f = scoreSpeech(it, said);
          $('#hd').textContent = '« ' + alts[0] + ' »';
          done(f, ST.mode === 'practice' && it.target ? '« ' + frT(it.target) + ' »' : '');
        };
        r.onerror = function () { $('#hd').textContent = 'Allow the microphone, or let Mama give the points.'; };
        r.onend = function () { b.textContent = '🎤 Parler'; };
        try { r.start(); } catch (e) {}
      };
    }
  };
  function phon(w) {
    w = norm(String(w).replace(/ç/gi, 's')).replace(/\s/g, '').replace(/eau/g, 'o').replace(/au/g, 'o').replace(/ph/g, 'f').replace(/qu/g, 'k').replace(/c([aou])/g, 'k$1').replace(/([a-z])\1+/g, '$1');
    for (var i = 0; i < 3 && w.length > 2; i++) w = w.replace(/(e|s|t|x|d|z|p)$/, '');
    return w.replace(/h/g, '');
  }
  function lev(a, b) { var m = [], i, j; for (i = 0; i <= b.length; i++) m[i] = [i]; for (j = 0; j <= a.length; j++) m[0][j] = j; for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (b[i - 1] === a[j - 1] ? 0 : 1)); return m[b.length][a.length]; }
  function heard(word, toks) { var p = phon(word); if (!p) return true; var t = toks.map(phon); if (t.indexOf(p) >= 0) return true; if (p.length <= 3) return t.join('').indexOf(p) >= 0; return t.some(function (x) { return x && lev(p, x) <= (p.length >= 6 ? 2 : 1); }); }
  function scoreSpeech(it, said) {
    var toks = norm(said).split(' ');
    if (it.keys) return it.keys.some(function (k) { return heard(k, toks); }) ? 1 : 0;
    var words = norm(it.target).split(' ').filter(Boolean), good = words.filter(function (w) { return heard(w, toks); }).length;
    var r = words.length ? good / words.length : 0; return r >= 0.85 ? 1 : r >= 0.5 ? 0.5 : 0;
  }

  /* ---------- tiempo ---------- */
  function startTimer(sec) { stopTimer(); ST.left = sec; ST.timer = setInterval(function () { ST.left--; tick(); if (ST.left <= 0) { stopTimer(); timeUp(); } }, 1000); }
  function stopTimer() { if (ST && ST.timer) { clearInterval(ST.timer); ST.timer = null; } }
  function tick() { var t = $('#tm'); if (t && ST.timer) { var m = Math.floor(ST.left / 60), s = ST.left % 60; t.textContent = '⏱ ' + m + ':' + (s < 10 ? '0' : '') + s; t.classList.toggle('low', ST.left <= 30); } }
  function timeUp() {
    var s = SK[ST.si][0];
    while (ST.qi < ST.per) { ST.log.push({ sk: s, lv: ST.level[s], u: ST.unit || 0, f: 0, t: 'time' }); ST.qi++; }
    ST.si++; if (ST.si >= SK.length) finish(); else intro();
  }

  /* ---------- seguridad del modo examen ---------- */
  var sec = null;
  function secureOn() {
    document.body.classList.add('exam');
    var wm = document.createElement('div'); wm.className = 'wm'; wm.setAttribute('aria-hidden', 'true');
    wm.innerHTML = new Array(40).join('<span>' + esc(ST.who.code || 'HADASH') + ' · DELF Prim · Hadash Academy</span>'); document.body.appendChild(wm);
    function block(e) { e.preventDefault(); warnTip('Copy and paste are off during the exam.'); }
    function keys(e) { if ((e.ctrlKey || e.metaKey) && /^[cvxpsa]$/i.test(e.key)) { e.preventDefault(); warnTip('That key is off during the exam.'); } }
    function away() { if (!ST || ST.finished) return; ST.leaves.push(new Date().toISOString().slice(11, 19)); stopTimerPause(); showAway(); }
    function vis() { if (document.hidden) away(); }
    function fs() { if (!(document.fullscreenElement || document.webkitFullscreenElement) && ST && !ST.finished) away(); }
    sec = { block: block, keys: keys, vis: vis, fs: fs, blur: away };
    ['copy', 'cut', 'paste', 'contextmenu'].forEach(function (ev) { document.addEventListener(ev, block); });
    document.addEventListener('keydown', keys); document.addEventListener('visibilitychange', vis);
    document.addEventListener('fullscreenchange', fs); document.addEventListener('webkitfullscreenchange', fs);
  }
  function secureOff() {
    document.body.classList.remove('exam'); var wm = $('.wm'); if (wm) wm.remove();
    if (!sec) return;
    ['copy', 'cut', 'paste', 'contextmenu'].forEach(function (ev) { document.removeEventListener(ev, sec.block); });
    document.removeEventListener('keydown', sec.keys); document.removeEventListener('visibilitychange', sec.vis);
    document.removeEventListener('fullscreenchange', sec.fs); document.removeEventListener('webkitfullscreenchange', sec.fs);
    sec = null;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  }
  var paused = null;
  function stopTimerPause() { if (ST.timer) { paused = ST.left; stopTimer(); } }
  function showAway() {
    if ($('.away')) return;
    var d = document.createElement('div'); d.className = 'away';
    d.innerHTML = '<div><b>⚠️ You left the exam.</b><p>This was recorded for your teacher (' + ST.leaves.length + ').<br><span class="es">Saliste del examen. Quedó anotado para tu maestra.</span></p><button class="btn" type="button">Continuer l’examen</button></div>';
    document.body.appendChild(d);
    $('button', d).onclick = function () {
      d.remove(); try { var de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || function () {}).call(de); } catch (e) {}
      if (paused !== null) { startTimer(paused); paused = null; }
    };
  }
  function warnTip(t) { var w = $('.tip') || document.createElement('div'); w.className = 'tip'; w.textContent = t; document.body.appendChild(w); clearTimeout(w._t); w._t = setTimeout(function () { w.remove(); }, 1800); }

  /* ---------- resultado ---------- */
  function finish() {
    stopTimer(); ST.finished = true; secureOff();
    var sc = {}, review = {};
    SK.forEach(function (s) {
      var items = ST.log.filter(function (l) { return l.sk === s[0]; }), max = ST.per * 3, got = 0;
      items.forEach(function (l) { got += l.f * l.lv; if (l.f < 0.75 && l.u) review[l.u] = (review[l.u] || 0) + 1; });
      sc[s[0]] = Math.round(25 * got / max * 2) / 2;
      if (s[0] === 'po' && ST.eli) { sc.po = ST.eli.score; if (sc.po < 12.5) (ST.unit ? [ST.unit] : [1, 2, 3, 4, 5, 6]).forEach(function (n) { if (ST.unit) review[n] = (review[n] || 0) + 1; }); }
    });
    var total = Math.round((sc.co + sc.ce + sc.pe + sc.po) * 2) / 2, pass = total >= 50 && SK.every(function (s) { return sc[s[0]] >= 5; });
    var lvl = pass ? 'Prête pour le DELF Prim A1.1' : total >= 35 ? 'Presque prête' : 'On continue à pratiquer';
    var rev = Object.keys(review).sort(function (a, b) { return review[b] - review[a]; }).map(Number);
    var res = { id: Date.now().toString(36), code: ST.who.code || '', kind: ST.kind, mode: ST.mode, date: new Date().toISOString(), co: sc.co, ce: sc.ce, pe: sc.pe, po: sc.po, total: total, pass: pass, level: lvl, review: rev, leaves: ST.leaves.length, leaveTimes: ST.leaves.slice(0, 20), mins: Math.round((Date.now() - ST.t0) / 60000),
      crit: ST.eli ? ST.eli.crit : null, note: ST.eli ? ST.eli.teacher : '', conv: ST.eli ? ST.eli.conv.slice(0, 30).map(function (c) { return { who: c.who, t: String(c.t).slice(0, 300) }; }) : [] };
    var all = store('fl-delf-results') || []; all.push(res); store('fl-delf-results', all.slice(-60));
    var sent = '';
    if (res.code) { var pend = store('fl-delf-pending') || []; pend.push(res); store('fl-delf-pending', pend); sendPending(function (okN) { var s = $('#sent'); if (s) s.innerHTML = okN ? '✅ Saved for your teacher.' : '💾 Saved on this device. It will be sent to your teacher later.'; }); sent = '<p class="hint" id="sent">Sending to your teacher…</p>'; }
    app.innerHTML = head('Mon résultat', (ST.kind === 'full' ? 'Examen complet' : 'Unité ' + ST.unit) + ' · ' + (ST.mode === 'exam' ? 'Mode examen' : 'Mode pratique')) +
      '<main class="wrap"><section class="card res"><div class="big ' + (pass ? 'pass' : total >= 35 ? 'almost' : 'more') + '">' + total + '<small>/ 100</small></div>' +
      '<h2 style="justify-content:center">' + (pass ? '🌟 ' : total >= 35 ? '👏 ' : '💪 ') + esc(lvl) + '</h2>' +
      '<p class="hint" style="text-align:center">' + (pass ? 'Great work! You reached 50/100 and at least 5/25 in each part.' : 'The goal: 50/100 and at least 5/25 in each part. You can do it!') + '<br><b>This is a guide only, not an official result.</b></p>' +
      '<div class="bars">' + SK.map(function (s) { var v = sc[s[0]]; return '<div class="barrow"><span>' + s[1] + ' ' + s[3] + '</span><span class="barbg"><span class="barfg' + (v < 5 ? ' low' : '') + '" style="width:' + (v * 4) + '%"></span></span><b>' + v + ' / 25</b></div>'; }).join('') + '</div>' +
      (rev.length ? '<h3>📚 Units to review</h3><div class="revu">' + rev.map(function (n) { var u = D.units[n - 1]; return '<a class="chip" href="../unit-' + n + '/" style="--c:' + u.color + '">Unité ' + n + ' · ' + frT(u.fr) + '</a>'; }).join('') + '</div>' : '<p>🎉 No units to review. Super !</p>') +
      (ST.mode === 'exam' ? '<p class="hint">Times you left the exam: <b>' + res.leaves + '</b></p>' : '') + sent +
      '<p style="margin-top:16px"><button class="btn" id="again">↺ Try again (new questions)</button> <button class="btn ghost" id="menu">Menu</button></p></section></main>';
    speak(pass ? 'Bravo ! Super travail !' : 'Bien joué ! On continue !');
    $('#again').onclick = function () { start(ST.who, ST.mode, ST.kind); if (ST.mode === 'exam') {} };
    $('#menu').onclick = function () { menu(ST.who); };
  }
  function sendPending(cb) {
    var pend = store('fl-delf-pending') || [], code = store('hadash-sunny-code');
    if (!pend.length) { if (cb) cb(0); return; }
    var ok = 0, left = [];
    Promise.all(pend.map(function (r) {
      if (!r.code || r.code !== code) { left.push(r); return null; }
      return api({ code: r.code, action: 'delf_save', result: r }).then(function (j) { if (j._status === 200 && j.ok) ok++; else left.push(r); }).catch(function () { left.push(r); });
    })).then(function () { store('fl-delf-pending', left); if (cb) cb(ok); });
  }

  login();
})();
