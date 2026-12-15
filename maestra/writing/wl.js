/* Writing Lab · Hadash Academy (private: only with the teacher code)
   Profiles (Elisha, Joseph, Mamá…), two tracks (Little Writers / Teen Writers), lessons from lessons.js,
   AI feedback and a virtual tutor (Ms. Taylor) through the Sunny bridge. Progress is saved on this device. */
(function () {
  var URL_ = 'https://hadash-sunny.dream-inenglish25.workers.dev/';
  var app = document.getElementById('app'), WL = window.WL;
  var S = window.speechSynthesis;
  function $(q, r) { return (r || document).querySelector(q); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function device() { var d = get('hadash-device', ''); if (!/^[a-z0-9-]{16,64}$/i.test(d || '')) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(16) + Math.random().toString(16).slice(2)); set('hadash-device', d); } return d; }
  var teacher = sessionStorage.getItem('hadash-teacher') || '';

  /* ---------- voice ---------- */
  function voice() { var vs = (S && S.getVoices() || []).filter(function (v) { return /^en[-_]us/i.test(v.lang); });
    return vs.filter(function (v) { return /jenny|aria|ava|samantha|zira|female|google us/i.test(v.name); })[0] || vs[0] || null; }
  function speak(t, rate) { if (!S) return; try { S.cancel(); } catch (e) {} setTimeout(function () { var u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = rate || .9; var v = voice(); if (v) u.voice = v; S.speak(u); }, 80); }

  /* ---------- AI through the bridge ---------- */
  function ai(prompt) {
    return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: teacher, device: device(), messages: [{ role: 'user', content: prompt }] }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw (j && j.error) || ('error ' + r.status); return String(j.text || j.reply || ''); }); });
  }
  function json(t) { var m = String(t).match(/\{[\s\S]*\}/); if (!m) throw 'bad'; return JSON.parse(m[0]); }
  var SAFE = 'Keep everything positive and family-friendly. Never mention magic, witches, ghosts, monsters, spirits, Halloween, Carnival or other religions’ festivals.';

  /* ---------- gate: teacher code ---------- */
  function gate(msg) {
    app.innerHTML = '<div class="card"><h1>✍️ Writing Lab</h1><p>Este laboratorio es privado. Escribe tu código de maestra para entrar.</p>' + (msg ? '<p class="err">' + esc(msg) + '</p>' : '') +
      '<form id="gf" class="meta"><input id="gc" placeholder="HADASH-…" autocomplete="off" style="padding:10px 12px;border-radius:12px;border:2px solid #dfe7ff;font:700 16px Nunito"> <button class="btn">Entrar</button></form></div>';
    $('#gf').onsubmit = function (e) { e.preventDefault(); check($('#gc').value.trim().toUpperCase()); };
  }
  function check(code) {
    if (!code) return gate();
    fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check', code: code, device: device() }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) { if (x.ok && x.j.role === 'teacher') { teacher = code; sessionStorage.setItem('hadash-teacher', code); home(); } else gate('Ese código no es de maestra.'); })
      .catch(function () { gate('No pude comprobar el código. Revisa el internet.'); });
  }

  /* ---------- profiles ---------- */
  var DEF = [{ id: 'elisha', name: 'Elisha', em: '🧒', track: 'little' }, { id: 'joseph', name: 'Joseph', em: '🧑', track: 'teen' }, { id: 'mama', name: 'Mamá', em: '👩‍🏫', track: 'adult' }];
  function profiles() { return get('wl-profiles', DEF); }
  var P = null, TL = { little: 'Little Writers · K–1', teen: 'Teen Writers · Grade 7 → 12', adult: 'Adults · IELTS + Professional Writing' };
  function prog() { return get('wl-prog-' + P.id, {}); }
  function saveProg(id, val) { var p = prog(); p[id] = Object.assign(p[id] || {}, val); set('wl-prog-' + P.id, p); }
  function hist() { return get('wl-hist-' + P.id, []); }

  function home() {
    var ps = profiles();
    app.innerHTML = '<h1>¿Quién escribe hoy?</h1><div class="grid">' + ps.map(function (p, i) {
      return '<div class="prof" data-i="' + i + '"><span class="em">' + p.em + '</span>' + esc(p.name) + '<small>' + TL[p.track] + '</small></div>';
    }).join('') + '</div><div class="card"><h3>👩‍🏫 Para la maestra</h3><p class="note">Todo se guarda en esta computadora. Desde cada perfil puedes ver lo que escribió y la corrección del tutor. Puedes cambiar los nombres aquí:</p>' +
      ps.map(function (p, i) { return '<div class="meta"><input data-n="' + i + '" value="' + esc(p.name) + '" style="padding:6px 10px;border-radius:10px;border:2px solid #dfe7ff;font:700 15px Nunito"><select data-t="' + i + '" style="padding:6px;border-radius:10px"><option value="little"' + (p.track === 'little' ? ' selected' : '') + '>Little Writers</option><option value="teen"' + (p.track === 'teen' ? ' selected' : '') + '>Teen Writers</option><option value="adult"' + (p.track === 'adult' ? ' selected' : '') + '>Adults: IELTS + Professional</option></select></div>'; }).join('') + '</div>';
    app.querySelectorAll('.prof').forEach(function (d) { d.onclick = function () { P = profiles()[+d.dataset.i]; track(); }; });
    app.querySelectorAll('[data-n]').forEach(function (i) { i.onchange = function () { var ps = profiles(); ps[+i.dataset.n].name = i.value.trim() || ps[+i.dataset.n].name; set('wl-profiles', ps); }; });
    app.querySelectorAll('[data-t]').forEach(function (s) { s.onchange = function () { var ps = profiles(); ps[+s.dataset.t].track = s.value; set('wl-profiles', ps); home(); }; });
  }

  function track() {
    var T = WL[P.track], pr = prog();
    app.innerHTML = '<p><a href="#" id="bk" class="note">← Perfiles</a></p><h1>' + P.em + ' ' + esc(P.name) + ' · ' + TL[P.track] + '</h1>' +
      T.map(function (L, li) {
        return '<div class="card lvl"><h2>' + esc(L.level) + '</h2><p class="note">' + esc(L.note) + '</p>' + L.lessons.map(function (x) {
          var p = pr[x.id] || {}, st = p.stars ? '⭐'.repeat(p.stars) : p.done ? '✅' : '';
          return '<div class="lesson" data-id="' + x.id + '"><span>' + esc(x.title) + '<small>' + esc(x.goal) + '</small></span><span class="st">' + st + '</span></div>';
        }).join('') + '</div>';
      }).join('') + '<div class="card hist"><h2>📒 Lo que ha escrito</h2>' + histHtml() + '</div>';
    $('#bk').onclick = function (e) { e.preventDefault(); home(); };
    app.querySelectorAll('.lesson').forEach(function (d) { d.onclick = function () { open(d.dataset.id); }; });
  }
  function histHtml() {
    var h = hist().slice().reverse();
    if (!h.length) return '<p class="note">Todavía nada. ¡A escribir!</p>';
    return h.slice(0, 30).map(function (x) {
      return '<div class="item"><b>' + esc(x.title) + '</b> <span class="note">' + esc(x.date) + '</span>' + (x.score ? ' · <b>' + esc(x.score) + '</b>' : '') + '<pre>' + esc(x.text) + '</pre>' + (x.parent ? '<div class="note">👩‍🏫 ' + esc(x.parent) + '</div>' : '') + '</div>';
    }).join('');
  }
  function find(id) { var r = null; ['little', 'teen', 'adult'].forEach(function (t) { WL[t].forEach(function (L) { L.lessons.forEach(function (x) { if (x.id === id) r = { x: x, level: L.level }; }); }); }); return r; }

  /* ---------- a lesson ---------- */
  function open(id) {
    var f = find(id), x = f.x, kid = P.track === 'little';
    app.innerHTML = '<p><a href="#" id="bk" class="note">← ' + esc(P.name) + '</a></p><h1>' + esc(x.title) + '</h1><p><span class="goal">🎯 ' + esc(x.goal) + '</span>' + (x.std ? '<span class="std">📘 ' + esc(x.std) + '</span>' : '') + '</p>' +
      '<div class="teach"><b>👩‍🏫 Ms. Taylor explains</b> <button class="say" id="rd">🔊 Read to me</button><ul>' + x.teach.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '<div id="act"></div>' + tutorHtml();
    $('#bk').onclick = function (e) { e.preventDefault(); if (S) S.cancel(); track(); };
    $('#rd').onclick = function () { speak(x.teach.join(' '), kid ? .85 : .95); };
    ({ letters: letters, sounds: sounds, build: build, sight: sight, write: write })[x.type](x, $('#act'));
    tutor(x, f.level);
  }

  /* ---------- Little Writers activities ---------- */
  var ABC = { A: ['apple', '🍎'], B: ['ball', '⚽'], C: ['cat', '🐱'], D: ['dog', '🐶'], E: ['egg', '🥚'], F: ['fish', '🐟'], G: ['goat', '🐐'], H: ['hat', '🎩'], I: ['igloo', '🧊'], J: ['juice', '🧃'], K: ['kite', '🪁'], L: ['lion', '🦁'], M: ['moon', '🌙'], N: ['nest', '🪺'], O: ['octopus', '🐙'], P: ['pig', '🐷'], Q: ['queen', '👑'], R: ['rabbit', '🐰'], S: ['sun', '☀️'], T: ['tree', '🌳'], U: ['umbrella', '☂️'], V: ['van', '🚐'], W: ['whale', '🐳'], X: ['fox', '🦊'], Y: ['yo-yo', '🪀'], Z: ['zebra', '🦓'] };
  function letters(x, el) {
    el.innerHTML = '<div class="card"><div class="letters">' + Object.keys(ABC).map(function (k) { return '<button data-k="' + k + '">' + k + k.toLowerCase() + '</button>'; }).join('') + '</div></div>' +
      '<div class="card trace"><div><p class="big" id="lb">Aa</p><p class="emoji" id="le">🍎</p><p id="lw"><b>apple</b></p></div><div><canvas id="cv" width="420" height="260"></canvas><p><button class="btn ghost small" id="clr">🧽 Clear</button> <span class="note">Trace the letters with your finger or the mouse.</span></p></div></div>';
    var cv = $('#cv'), c = cv.getContext('2d'), cur = 'A', drawing = false;
    function guide() { c.clearRect(0, 0, cv.width, cv.height); c.font = '700 200px Fredoka, Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e3eaff'; c.fillText(cur + cur.toLowerCase(), 210, 140); c.strokeStyle = '#2f6feb'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round'; }
    function show(k) { cur = k; $('#lb').textContent = k + k.toLowerCase(); $('#le').textContent = ABC[k][1]; $('#lw').innerHTML = '<b>' + ABC[k][0] + '</b>'; guide();
      speak(k === 'X' ? 'X. X is at the end of fox. Fox.' : k + '. ' + k + ' is for ' + ABC[k][0] + '. ' + ABC[k][0] + '.', .8);
      el.querySelectorAll('[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); }); saveProg(x.id, { done: 1 }); }
    el.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { show(b.dataset.k); }; });
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
    cv.onpointerdown = function (e) { drawing = true; var p = pos(e); c.beginPath(); c.moveTo(p[0], p[1]); cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = function (e) { if (!drawing) return; var p = pos(e); c.lineTo(p[0], p[1]); c.stroke(); };
    cv.onpointerup = function () { drawing = false; };
    $('#clr').onclick = guide; guide();
  }
  function rounds(x, el, n, make) {
    var i = 0, ok = 0;
    function next() {
      if (i >= n) { var st = ok >= n - 1 ? 3 : ok >= n * .6 ? 2 : 1; saveProg(x.id, { stars: Math.max(st, (prog()[x.id] || {}).stars || 0), done: 1 });
        el.innerHTML = '<div class="card"><p class="stars">' + '⭐'.repeat(st) + '</p><h2>' + ok + ' / ' + n + '</h2><button class="btn" id="ag">🔁 Play again</button></div>'; speak(st === 3 ? 'Amazing! Great job!' : 'Good job! Let\'s practice again!'); $('#ag').onclick = function () { rounds(x, el, n, make); }; return; }
      make(el, i, function (good) { if (good) ok++; i++; setTimeout(next, good ? 700 : 1300); });
    }
    next();
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sounds(x, el) {
    var keys = shuffle(Object.keys(ABC).filter(function (k) { return k !== 'X'; }));
    rounds(x, el, 10, function (el, i, done) {
      var k = keys[i], w = ABC[k], opts = shuffle([k].concat(shuffle(keys.filter(function (q) { return q !== k; })).slice(0, 2)));
      el.innerHTML = '<div class="card"><p class="note">' + (i + 1) + ' / 10</p><p class="emoji">' + w[1] + '</p><p><button class="say" id="hw">🔊 ' + w[0] + '</button></p><p>What is the FIRST sound?</p><div class="opts">' + opts.map(function (o) { return '<button data-o="' + o + '">' + o.toLowerCase() + '</button>'; }).join('') + '</div></div>';
      var hear = function () { speak(w[0] + '. ' + w[0] + '.', .75); }; $('#hw').onclick = hear; hear();
      el.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { var good = b.dataset.o === k; b.classList.add(good ? 'ok' : 'no'); if (!good) el.querySelector('[data-o="' + k + '"]').classList.add('ok'); speak(good ? 'Yes! ' + w[0] + ' starts with ' + k : w[0] + ' starts with ' + k); el.querySelectorAll('[data-o]').forEach(function (z) { z.disabled = true; }); done(good); }; });
    });
  }
  function build(x, el) {
    var words = shuffle(x.words);
    rounds(x, el, 8, function (el, i, done) {
      var w = words[i][0], em = words[i][1], extra = shuffle('abcdefghijklmnoprstuw'.split('').filter(function (c) { return w.indexOf(c) < 0; })).slice(0, 2);
      var tiles = shuffle(w.split('').concat(extra)), got = [];
      el.innerHTML = '<div class="card"><p class="note">' + (i + 1) + ' / 8</p><p class="emoji">' + em + '</p><p><button class="say" id="hw">🔊 Listen</button> <button class="say" id="sl">🐢 Sound it out</button></p><div class="slots">' + w.split('').map(function () { return '<span></span>'; }).join('') + '</div><div class="opts">' + tiles.map(function (t, j) { return '<button data-j="' + j + '">' + t + '</button>'; }).join('') + '</div><button class="btn ghost small" id="und">↩ Undo</button></div>';
      var hear = function () { speak(w + '.', .75); }; $('#hw').onclick = hear; hear();
      $('#sl').onclick = function () { speak(w.split('').join('... ') + '... ' + w, .55); };
      var slots = el.querySelectorAll('.slots span');
      function paint() { slots.forEach(function (s, k) { s.textContent = got[k] != null ? tiles[got[k]] : ''; }); el.querySelectorAll('[data-j]').forEach(function (b) { b.disabled = got.indexOf(+b.dataset.j) >= 0; }); }
      el.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { got.push(+b.dataset.j); paint();
        if (got.length === w.length) { var made = got.map(function (k) { return tiles[k]; }).join(''), good = made === w; slots.forEach(function (s, k) { s.style.borderColor = good ? '#1fae6b' : '#e0533d'; if (!good) s.textContent = w[k]; }); speak(good ? 'Yes! ' + w + '!' : 'It is ' + w.split('').join(', ') + '. ' + w); done(good); } }; });
      $('#und').onclick = function () { got.pop(); paint(); };
    });
  }
  function sight(x, el) {
    var words = shuffle(x.words);
    rounds(x, el, 10, function (el, i, done) {
      var w = words[i], opts = shuffle([w].concat(shuffle(x.words.filter(function (q) { return q !== w; })).slice(0, 3)));
      el.innerHTML = '<div class="card"><p class="note">' + (i + 1) + ' / 10</p><p><button class="btn" id="hw">🔊 Listen</button></p><p>Tap the word you hear.</p><div class="opts">' + opts.map(function (o) { return '<button data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>';
      var hear = function () { speak(w + '.', .7); }; $('#hw').onclick = hear; hear();
      el.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { var good = b.dataset.o === w; b.classList.add(good ? 'ok' : 'no'); if (!good) el.querySelector('[data-o="' + w + '"]').classList.add('ok'); speak(good ? 'Yes! ' + w : 'This word is ' + w); el.querySelectorAll('[data-o]').forEach(function (z) { z.disabled = true; }); done(good); }; });
    });
  }

  /* ---------- writing with AI feedback ---------- */
  function write(x, el) {
    var kid = P.track === 'little', draftKey = 'wl-draft-' + P.id + '-' + x.id, draft = get(draftKey, { text: '', plan: [] });
    el.innerHTML = '<div class="card">' + (x.prompt ? '<h3>✏️ ' + esc(x.prompt) + '</h3>' : '<h3>✏️ Your turn!</h3>') +
      (x.frames ? '<p class="note">Sentence starters (tap to use):</p><div class="frames">' + x.frames.map(function (f) { return '<button data-f="' + esc(f) + '">' + esc(f) + '</button>'; }).join('') + '</div>' : '') +
      (x.plan ? '<details open><summary><b>🗺️ Plan first</b></summary><div class="plan">' + x.plan.map(function (p, i) { return '<label>' + esc(p) + '<input data-p="' + i + '" value="' + esc(draft.plan[i] || '') + '"></label>'; }).join('') + '</div></details>' : '') +
      '<textarea id="tx" class="' + (kid ? 'kid' : '') + '" placeholder="' + (kid ? 'Write here…' : 'Write your text here…') + '" spellcheck="false">' + esc(draft.text) + '</textarea>' +
      '<div class="meta"><span id="wc">0 words</span><span>Goal: ' + x.minWords + '+ words</span>' + (x.timer ? '<span id="tm">⏱️ ' + x.timer + ':00</span><button class="btn ghost small" id="ts">▶ Start timer</button>' : '') + '</div>' +
      '<div class="check"><b>✅ Before you send, check:</b>' + (kid ? ['Capital letter at the start', 'Finger spaces between words', 'A period ( . ) at the end'] : ['Capital letters and end punctuation', 'Every paragraph has a main idea', 'I used transition words', 'I read it aloud and fixed mistakes']).map(function (c) { return '<label><input type="checkbox"> ' + c + '</label>'; }).join('') + '</div>' +
      (x.model ? '<details><summary><b>👀 See an example</b></summary><p class="model">' + esc(x.model) + '</p></details>' : '') +
      '<p><button class="btn green" id="go">✨ Check my writing</button></p><div id="fb"></div></div>';
    var tx = $('#tx');
    function count() { var n = (tx.value.match(/[A-Za-zÁÉÍÓÚáéíóúñÑ'’-]+/g) || []).length; $('#wc').textContent = n + ' words'; $('#wc').style.color = n >= x.minWords ? '#1fae6b' : ''; return n; }
    function keep() { set(draftKey, { text: tx.value, plan: Array.prototype.map.call(el.querySelectorAll('[data-p]'), function (i) { return i.value; }) }); }
    tx.oninput = function () { count(); keep(); }; el.querySelectorAll('[data-p]').forEach(function (i) { i.oninput = keep; }); count();
    el.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { tx.value += (tx.value && !/\s$/.test(tx.value) ? ' ' : '') + b.dataset.f.replace('___', ''); tx.focus(); keep(); count(); }; });
    if (x.timer) { var left = x.timer * 60, ti = null; $('#ts').onclick = function () { if (ti) return; this.disabled = true; ti = setInterval(function () { left--; $('#tm').textContent = '⏱️ ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2); if (left <= 0) { clearInterval(ti); $('#tm').textContent = '⏱️ Time!'; speak('Time is up! Check your writing and send it.'); } }, 1000); }; }
    $('#go').onclick = function () {
      var text = tx.value.trim(); if (count() < Math.min(3, x.minWords)) { $('#fb').innerHTML = '<p class="err">Write a little more first.</p>'; return; }
      var btn = this; btn.disabled = true; $('#fb').innerHTML = '<p class="note">👩‍🏫 Ms. Taylor is reading your writing…</p>';
      var plan = Array.prototype.map.call(el.querySelectorAll('[data-p]'), function (i, k) { return x.plan[k] + ': ' + i.value; }).join('\n');
      ai(feedbackPrompt(x, text, plan, kid)).then(json).then(function (r) { btn.disabled = false; showFb(x, r, kid, text); })
        .catch(function (e) { btn.disabled = false; $('#fb').innerHTML = '<p class="err">I could not check it right now (' + esc(e) + '). Your text is saved. Try again in a moment.</p>'; });
    };
  }
  function feedbackPrompt(x, text, plan, kid) {
    if (kid) return 'You are Ms. Taylor, a warm American kindergarten / first-grade writing teacher. A young child learning to write in English wrote this for the lesson "' + x.title + '" (goal: ' + x.goal + '). ' + SAFE +
      '\nBe very encouraging. Use very simple words. Focus on ONE thing only.\nReply ONLY with JSON: {"stars":1-3,"praise":"one short happy sentence","fix":"one tiny thing to fix, with the corrected example","better":"the child’s text rewritten correctly (keep their ideas, simple words)","next":"one short next step","parent":"one sentence in Spanish for the mom: what the child did well and what to practice"}\n\nChild’s writing:\n' + text;
    if (x.placement) return 'You are Ms. Taylor, an experienced American middle-school English Language Arts teacher. A bilingual student from the Dominican Republic wrote this placement sample. ' + SAFE +
      '\nEstimate the student’s writing level against the US Common Core writing standards (Grade 3 to Grade 12). Reply ONLY with JSON: {"grade":"e.g. Grade 6","scores":{"Ideas":1-4,"Organization":1-4,"Voice":1-4,"Word choice":1-4,"Sentence fluency":1-4,"Conventions":1-4},"praise":"2 sentences","fixes":["3 short, specific things to work on, with examples"],"better":"one improved sentence or short paragraph from the student’s text","next":"which lessons to start with in this course: Review 1 (sentences), Review 2 (paragraphs), Review 3 (multi-paragraph) or Grade 7 lessons","parent":"2 sentences in Spanish for the mom with the level and the plan"}\n\nTopic: ' + x.prompt + '\n\nStudent’s writing:\n' + text;
    if (x.ielts) return 'You are an experienced IELTS Writing examiner and teacher. Mark this IELTS Writing Task ' + x.ielts + ' (' + (x.std || '') + ') answer with the official public band descriptors. ' + SAFE +
      '\nReply ONLY with JSON: {"band":"overall band like 6.5","scores":{"' + (x.ielts === 1 ? 'Task Achievement' : 'Task Response') + '":0-9,"Coherence & Cohesion":0-9,"Lexical Resource":0-9,"Grammatical Range & Accuracy":0-9},"praise":"2 specific sentences","fixes":["3 specific improvements with examples from the text and how to fix them to reach the next band"],"better":"rewrite the weakest paragraph at band 7.5–8 level, keeping the ideas","next":"one clear goal for the next attempt","parent":"2 sentences in Spanish summarising the band and what to practice"}' +
      '\n\nQuestion: ' + x.prompt + '\nWord count expected: ' + x.minWords + '+\n\nCandidate’s answer:\n' + text;
    if (x.pro) return 'You are a professional business-writing coach for Spanish-speaking professionals who write in English at work. ' + SAFE +
      '\nLesson: "' + x.title + '" — goal: ' + x.goal + '. Task: ' + x.prompt + '\nEvaluate the text. Reply ONLY with JSON: {"scores":{"Purpose & clarity":1-4,"Structure":1-4,"Tone & politeness":1-4,"Grammar & spelling":1-4,"Word choice":1-4},"praise":"2 specific sentences","fixes":["3 specific improvements with examples from the text"],"better":"a complete, polished professional version of the email/text (with a subject line if it is an email)","next":"one tip to remember for future emails","parent":"2 sentences in Spanish explaining the main improvements"}\n\nText:\n' + text;
    return 'You are Ms. Taylor, an experienced American middle-school English Language Arts teacher, coaching a bilingual Dominican student in the US Common Core writing standards (' + (x.std || '') + '). Lesson: "' + x.title + '" — goal: ' + x.goal + '. Task: ' + (x.prompt || '') + '. Expected length: ' + x.minWords + '+ words. ' + SAFE +
      '\nGrade with the 6 Traits of Writing (1 = beginning, 4 = strong). Be honest, specific and encouraging, like a good teacher.\nReply ONLY with JSON: {"scores":{"Ideas":1-4,"Organization":1-4,"Voice":1-4,"Word choice":1-4,"Sentence fluency":1-4,"Conventions":1-4},"praise":"2 specific sentences","fixes":["3 specific improvements, each with an example from the text and how to fix it"],"better":"rewrite the weakest paragraph or 2–3 sentences in an improved way, keeping the student’s ideas","next":"one clear goal for the next draft","parent":"2 sentences in Spanish for the mom: progress and what to practice"}' +
      (plan ? '\n\nStudent’s plan:\n' + plan : '') + '\n\nStudent’s writing:\n' + text;
  }
  function showFb(x, r, kid, text) {
    var html = '<div class="fb">';
    var score = '';
    if (kid) { var st = Math.max(1, Math.min(3, +r.stars || 1)); score = '⭐'.repeat(st); html += '<p class="stars">' + score + '</p>'; saveProg(x.id, { stars: Math.max(st, (prog()[x.id] || {}).stars || 0), done: 1 }); }
    else { var sc = r.scores || {}, ks = Object.keys(sc), avg = ks.length ? ks.reduce(function (a, k) { return a + (+sc[k] || 0); }, 0) / ks.length : 0; score = r.band ? 'IELTS band ' + r.band : (r.grade ? r.grade + ' · ' : '') + avg.toFixed(1) + '/4';
      var mx = r.band ? 9 : 4; html += (r.band ? '<h2>📊 Estimated band: ' + esc(r.band) + '</h2>' : r.grade ? '<h2>📊 Your level: ' + esc(r.grade) + '</h2>' : '') + '<div class="scores">' + ks.map(function (k) { return '<div>' + esc(k) + '<b>' + esc(sc[k]) + ' / ' + mx + '</b></div>'; }).join('') + '</div>';
      var rel = r.band ? avg / 9 * 4 : avg; saveProg(x.id, { done: 1, stars: rel >= 3.5 ? 3 : rel >= 2.5 ? 2 : 1 }); }
    html += '<p>👏 <b>' + esc(r.praise) + '</b></p>';
    if (r.fix) html += '<p>🔧 ' + esc(r.fix) + '</p>';
    if (r.fixes) html += '<p><b>🔧 To improve:</b></p><ul>' + r.fixes.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>';
    if (r.better) html += '<div class="better"><b>✨ A better way:</b><br>' + esc(r.better) + ' <button class="say" id="sb">🔊</button></div>';
    if (r.next) html += '<p>🎯 <b>Next:</b> ' + esc(r.next) + '</p>';
    if (r.parent) html += '<div class="parent">👩‍🏫 <b>Para mamá:</b> ' + esc(r.parent) + '</div>';
    $('#fb').innerHTML = html + '</div>';
    if ($('#sb')) $('#sb').onclick = function () { speak(r.better); };
    if (kid) speak(r.praise + ' ' + (r.fix || ''), .85);
    var h = hist(); h.push({ id: x.id, title: x.title, date: new Date().toLocaleDateString('es-DO'), text: text, score: score, parent: r.parent || '' }); set('wl-hist-' + P.id, h.slice(-120));
  }

  /* ---------- virtual tutor (hologram) ---------- */
  function tutorHtml() {
    return '<div class="card" id="tut"><div style="display:flex;gap:14px;align-items:center"><div class="holo"><span>👩‍🏫</span></div><div><h3 style="margin:0">Ms. Taylor · your writing tutor</h3><p class="note" style="margin:2px 0 0">Ask me anything about this lesson. I explain like an American teacher.</p></div></div>' +
      '<div id="tlog" style="margin:10px 0"></div><form id="tf" class="meta" style="flex-wrap:nowrap"><input id="tq" placeholder="Ask Ms. Taylor… (English or Spanish)" style="flex:1;padding:10px 12px;border-radius:12px;border:2px solid #dfe7ff;font:600 15px Nunito"><button class="btn small">Ask</button></form>' +
      '<p class="frames"><button type="button" data-q="Explain this lesson to me step by step, like in class.">📖 Explain the lesson</button><button type="button" data-q="Give me an easy example and a harder example.">💡 Examples</button><button type="button" data-q="Help me get ideas for my writing.">🧠 Help me with ideas</button></p></div>' +
      '<style>.holo{width:74px;height:74px;border-radius:50%;display:grid;place-items:center;font-size:40px;background:radial-gradient(circle,#1b3a8a,#0b1a3a);box-shadow:0 0 0 3px #3fe7ff,0 0 22px #3fe7ff;animation:hf 3s ease-in-out infinite;position:relative;overflow:hidden}.holo::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(63,231,255,.18) 0 2px,transparent 2px 5px);animation:hs 4s linear infinite}.holo.talk{box-shadow:0 0 0 3px #ffd45e,0 0 30px #ffd45e}@keyframes hf{50%{transform:translateY(-4px)}}@keyframes hs{to{background-position:0 40px}}.tmsg{padding:8px 12px;border-radius:12px;margin:6px 0;line-height:1.45}.tmsg.me{background:#eef3ff;text-align:right}.tmsg.t{background:#f0fbf5}</style>';
  }
  function tutor(x, level) {
    var kid = P.track === 'little', log = [], el = $('#tlog');
    var adult = P.track === 'adult'; var sys = 'You are Ms. Taylor, a friendly American ' + (kid ? 'kindergarten and first-grade' : adult ? 'IELTS and business-English writing' : 'middle-school English Language Arts') + ' teacher and writing tutor for ' + P.name + ', a bilingual student from the Dominican Republic. ' +
      'Current level: ' + level + '. Lesson: "' + x.title + '". Goal: ' + x.goal + '. Lesson notes: ' + x.teach.join(' ') + (x.prompt ? ' Writing task: ' + x.prompt : '') + '. ' + SAFE +
      ' Teach like a real teacher: clear, step by step, with short examples. ' + (kid ? 'Use very short, simple sentences a 6-year-old understands. ' : 'Keep answers under 150 words. ') +
      'Answer in English; if the student writes in Spanish, answer in simple English and add a short Spanish line at the end. Do not write the whole assignment for the student: guide them to do it themselves.' + (adult ? ' The student is an adult professional: be precise and practical.' : '');
    function add(who, t) { el.insertAdjacentHTML('beforeend', '<div class="tmsg ' + who + '">' + (who === 't' ? '👩‍🏫 ' : '') + esc(t) + '</div>'); }
    function ask(q) {
      add('me', q); log.push({ role: 'user', content: q }); var holo = $('.holo'); holo.classList.add('talk');
      var msgs = [{ role: 'user', content: sys }, { role: 'assistant', content: 'Hi! I’m Ms. Taylor. I’m ready to help.' }].concat(log.slice(-10));
      fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: teacher, device: device(), messages: msgs }) })
        .then(function (r) { return r.json(); }).then(function (j) { var t = String(j.text || j.reply || j.error || '…'); log.push({ role: 'assistant', content: t }); add('t', t); speak(t.replace(/\(.*?\)/g, ''), kid ? .85 : .95); })
        .catch(function () { add('t', 'Sorry, I can’t answer right now. Try again in a moment.'); })
        .then(function () { setTimeout(function () { holo.classList.remove('talk'); }, 1500); });
    }
    $('#tf').onsubmit = function (e) { e.preventDefault(); var q = $('#tq').value.trim(); if (q) { $('#tq').value = ''; ask(q); } };
    document.querySelectorAll('#tut [data-q]').forEach(function (b) { b.onclick = function () { ask(b.dataset.q); }; });
  }

  if (teacher) check(teacher); else gate();
})();
