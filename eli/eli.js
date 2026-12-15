/* Eli y Joe · conversación por voz con IA (puente de Sunny) para el speaking de los exámenes
   y para practicar. Personajes recortados de la portada de Funny Reading with Mama, animados en 2D.
   Uso:  EliTalk.mount(elemento, { lang:'en'|'fr', level:'A1', topic:'…', words:[…], questions:[…],
                                    turns:5, mode:'exam'|'practice', code:'HADASH-…' })
         → Promise con { score (0–25), crit:{fluency,vocabulary,grammar,pronunciation} (0–5), comment,
                          teacher, conv:[{who,t}], typed, heard }                                        */
(function () {
  'use strict';
  if (window.EliTalk) return;
  var URL_ = 'https://hadash-sunny.dream-inenglish25.workers.dev/';
  var BASE = (document.currentScript && document.currentScript.src || '/eli/eli.js').replace(/eli\.js.*$/, '');
  /* zonas de los ojos y la boca, en % de la imagen (580×680) */
  var FACES = {
    eli: { robot: { img: 'eli_robot.jpg?v=2', lids: [[43.3, 17.6, 4.4, 2.2], [51.2, 17.0, 3.8, 2.1]], mouth: [47.6, 21.9, 5.3, 1.5], skin: '#e6a088', glow: '255,110,210' }, img: 'eli.webp', eyes: [[12.1, 60.3, 10.3, 8.8], [31.0, 66.2, 12.1, 8.8]], mouth: [19, 75, 13.8, 6.6], skin: '#f7a45e' },
    joe: { robot: { img: 'joe_robot.jpg?v=1', lids: [[38.9, 20.4, 6.0, 2.8], [51.2, 19.0, 6.0, 2.8]], mouth: [43.3, 26.8, 11.5, 1.6], skin: '#eaa57f', glow: '80,200,255' }, img: 'joe.webp', eyes: [[42.2, 54.1, 13.8, 9.1], [64.1, 57.6, 11.7, 7.9]], mouth: [47.4, 68.8, 16.4, 7.1], skin: '#f6a259' }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function device() { var d = store('hadash-device'); if (!/^[a-z0-9-]{16,64}$/i.test(d || '')) { d = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(16) + Math.random().toString(16).slice(2) + 'abcdef'; try { localStorage.setItem('hadash-device', JSON.stringify(d)); } catch (e) {} } return d; }

  /* ---------------- personajes ---------------- */
  function avatar(key) {
    var f = FACES[key], name = key === 'eli' ? 'Eli' : 'Joe';
    if (f.robot) {   /* avatar holograma: robot humanoide con la cara del libro */
      var R = f.robot, box = function (b) { return 'left:' + b[0] + '%;top:' + b[1] + '%;width:' + b[2] + '%;height:' + b[3] + '%'; };
      return '<div class="ej-av ej-robo" data-k="' + key + '" style="--ej-glow:' + R.glow + ';--ej-skin:' + R.skin + '"><div class="ej-holo"><div class="ej-float">' +
        '<img src="' + BASE + R.img + '" alt="' + name + '" draggable="false">' + R.lids.map(function (b) { return '<span class="ej-lid2" style="' + box(b) + '"></span>'; }).join('') +
        '<span class="ej-mouth2" style="' + box(R.mouth) + '"></span><span class="ej-scan"></span><span class="ej-sweep"></span>' +
        '</div></div><b>' + name + '</b></div>';
    }
    var lids = f.eyes.map(function (e) { return '<span class="ej-lid" style="left:' + e[0] + '%;top:' + e[1] + '%;width:' + e[2] + '%;height:' + e[3] + '%"></span>'; }).join('');
    var m = f.mouth, bs = (100 / m[2] * 100) + '% ' + (100 / m[3] * 100) + '%', bp = (m[0] / (100 - m[2]) * 100) + '% ' + (m[1] / (100 - m[3]) * 100) + '%';
    return '<div class="ej-av" data-k="' + key + '" style="--ej-skin:' + f.skin + '"><div class="ej-pic"><img src="' + BASE + f.img + '" alt="' + name + '" draggable="false">' + lids +
      '<span class="ej-mouth" style="left:' + m[0] + '%;top:' + m[1] + '%;width:' + m[2] + '%;height:' + m[3] + '%;background-image:url(' + BASE + f.img + ');background-size:' + bs + ';background-position:' + bp + '"></span>' +
      '<span class="ej-hand">👋</span></div><b>' + name + '</b></div>';
  }
  /* aplausos: sonido corto hecho en el navegador (sin archivos) */
  var AC = null;
  function clapSound() {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var t0 = AC.currentTime;
      for (var i = 0; i < 7; i++) {
        var len = .09, buf = AC.createBuffer(1, Math.floor(AC.sampleRate * len), AC.sampleRate), d = buf.getChannelData(0);
        for (var j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 4);
        var src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
        src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1200 + Math.random() * 900; bp.Q.value = .8; g.gain.value = .45;
        src.connect(bp); bp.connect(g); g.connect(AC.destination); src.start(t0 + i * .16 + Math.random() * .03);
      }
    } catch (e) {}
  }
  function stage(root) {
    root.classList.add('ej');
    root.innerHTML = '<div class="ej-stage">' + avatar('eli') + avatar('joe') + '<div class="ej-bubble" id="ejb">…</div></div><div class="ej-prog" id="ejp"></div><div class="ej-ctrl" id="ejc"></div><div id="ejr"></div>';
    var avs = {}; Array.prototype.forEach.call(root.querySelectorAll('.ej-av'), function (a) { avs[a.getAttribute('data-k')] = a; });
    /* parpadeo natural, cada uno a su ritmo */
    Object.keys(avs).forEach(function (k) {
      (function loop() { setTimeout(function () { if (!document.body.contains(avs[k])) return; avs[k].classList.add('blink'); setTimeout(function () { avs[k].classList.remove('blink'); if (Math.random() < .2) { setTimeout(function () { avs[k].classList.add('blink'); setTimeout(function () { avs[k].classList.remove('blink'); }, 120); }, 180); } loop(); }, 130); }, 1800 + Math.random() * 3200); })();
    });
    return {
      avs: avs, root: root,
      bubble: function (html) { root.querySelector('#ejb').innerHTML = html; },
      wave: function (k) { var a = avs[k]; a.classList.remove('wave'); void a.offsetWidth; a.classList.add('wave'); setTimeout(function () { a.classList.remove('wave'); }, 2000); },
      cheer: function (k) {
        clapSound();
        var a = avs[k]; a.classList.remove('cheer'); void a.offsetWidth; a.classList.add('cheer'); setTimeout(function () { a.classList.remove('cheer'); }, 1100);
        var st = root.querySelector('.ej-stage'), r = a.getBoundingClientRect(), s0 = st.getBoundingClientRect();
        for (var i = 0; i < 10; i++) { var e = document.createElement('span'); e.className = 'ej-burst'; e.textContent = ['⭐', '🎉', '✨', '🌟'][i % 4];
          e.style.left = (r.left - s0.left + r.width / 2) + 'px'; e.style.top = (r.top - s0.top + r.height / 3) + 'px';
          e.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px'); e.style.setProperty('--dy', (-60 - Math.random() * 120) + 'px'); st.appendChild(e); setTimeout(function (x) { x.remove(); }.bind(null, e), 1200); }
      },
      talk: function (k, on) { avs[k].classList.toggle('speaking', !!on); },
      listen: function (on) { Object.keys(avs).forEach(function (k) { avs[k].classList.toggle('listening', !!on); }); }
    };
  }

  /* ---------------- voz ---------------- */
  var S = window.speechSynthesis;
  function pickVoice(lang, who) {
    var vs = ((S && S.getVoices()) || []).filter(function (v) { return lang === 'fr' ? /^fr/i.test(v.lang) : /^en[-_]us/i.test(v.lang); });
    var fem = /female|jenny|aria|ava|ana|emma|michelle|samantha|denise|vivienne|eloise|amelie|amélie|audrey|julie|google français|marie|celine|céline/i, mal = /\bmale\b|guy|andrew|brian|eric|davis|tony|henri|remy|rémy|paul|thomas|antoine|jean|claude/i;
    var good = function (v) { return /natural|neural|online|google|premium|enhanced/i.test(v.name) ? 1 : 0; };
    vs.sort(function (a, b) { return good(b) - good(a); });
    var want = vs.filter(function (v) { return (who === 'Joe' ? mal : fem).test(v.name); });
    return want[0] || vs[0] || null;
  }
  /* Chrome en Windows a veces se queda mudo: la voz "online" falla sin avisar, speak() justo después de cancel() se pierde,
     o la lista de voces todavía no ha cargado. Aquí esperamos las voces, damos un respiro después de cancel()
     y, si la voz no arranca en 2,5 s, reintentamos con una voz instalada en la computadora. */
  var KEEP = [];
  function voicesReady() {
    return new Promise(function (res) {
      if (!S || S.getVoices().length) return res();
      var t = setTimeout(res, 1500); S.addEventListener && S.addEventListener('voiceschanged', function h() { clearTimeout(t); S.removeEventListener('voiceschanged', h); res(); });
    });
  }
  function localVoice(lang, who) {
    var vs = S.getVoices().filter(function (v) { return v.localService && (lang === 'fr' ? /^fr/i.test(v.lang) : /^en/i.test(v.lang)); });
    var mal = /\bmale\b|guy|david|mark|george|andrew|paul|thomas/i;
    return (who === 'Joe' ? vs.filter(function (v) { return mal.test(v.name); })[0] : vs.filter(function (v) { return !mal.test(v.name); })[0]) || vs[0] || null;
  }
  function say(ui, lang, who, text) {
    return new Promise(function (res) {
      var k = who === 'Joe' ? 'joe' : 'eli';
      var done = false, fin = function () { if (done) return; done = true; ui.talk(k, false); res(); };
      if (!S) { ui.talk(k, true); setTimeout(fin, Math.min(6000, 400 + text.length * 55)); return; }
      ui.talk(k, true);
      voicesReady().then(function () {
        try { S.cancel(); } catch (e) {}
        setTimeout(function () { speak(pickVoice(lang, who), 0); }, 120);
      });
      function speak(v, attempt) {
        var started = false, dead = false, u = new SpeechSynthesisUtterance(text); KEEP.push(u); if (KEEP.length > 6) KEEP.shift();
        u.lang = lang === 'fr' ? 'fr-FR' : 'en-US'; if (v) u.voice = v;
        u.rate = lang === 'fr' ? 0.85 : 0.92; u.pitch = who === 'Joe' ? 1.15 : 1.3; u.volume = 1;
        u.onstart = function () { started = true; ui.talk(k, true); };
        u.onend = function () { if (!dead) fin(); };
        u.onerror = function () { if (dead) return; if (!started && attempt < 2) retry(); else fin(); };
        try { S.resume(); } catch (e) {}
        S.speak(u);
        var guard = setTimeout(function () { if (!started && !done && attempt < 2) retry(); }, 2500);
        function retry() { clearTimeout(guard); if (done || dead) return; dead = true; try { S.cancel(); } catch (e) {}
          setTimeout(function () { speak(attempt === 0 ? localVoice(lang, who) : null, attempt + 1); }, 150); }
        /* Chrome corta las frases largas: lo mantenemos despierto */
        var keep = setInterval(function () { if (done) return clearInterval(keep); if (S.speaking && !S.paused) { try { S.pause(); S.resume(); } catch (e) {} } }, 10000);
        setTimeout(function () { clearInterval(keep); if (!dead) fin(); }, 25000);
      }
    });
  }

  /* ---------------- IA (puente de Sunny) ---------------- */
  function ai(code, messages) {
    return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code, device: device(), messages: messages }) })
      .then(function (r) { if (r.status === 401) throw 'code'; if (r.status === 409) throw 'device'; if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw 'down-' + r.status + (j && j.error ? ' ' + j.error : ''); }); return r.json(); })
      .then(function (d) { if (d && d.error) throw d.error; return String(d.text || d.reply || '').trim(); });
  }
  var SAFE = 'Stay on safe, positive, family-friendly topics: family, friends, school, food, colors, animals, sports, hobbies, nature, science, helping others. Never mention magic, witches, ghosts, monsters, spirits, supernatural legends, Halloween, carnival, or religious festivals of other traditions.';
  /* variedad: cada sesión baraja preguntas y palabras, elige ángulos distintos y evita repetir lo que ya se preguntó antes */
  function shuf(a) { a = (a || []).slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var ANGLES = ['your daily routine', 'your weekend', 'a favorite place', 'a happy memory', 'your family', 'your best friend', 'food you like and dislike', 'a person you admire', 'your next vacation plans', 'comparing two things (which is better and why)', 'describing what you see around you right now', 'your school day', 'sports and games', 'animals and pets', 'nature and the weather', 'music and family-friendly movies', 'helping at home or in your community', 'technology, robots and inventions', 'travel and countries', 'your dreams for the future', 'a typical day of someone in your family', 'clothes and shopping', 'healthy habits', 'a problem and how you solved it'];
  function recentKey(o) { return 'eli-recent-' + o.lang + '-' + String(o.topic).slice(0, 60); }
  function recent(o) { return store(recentKey(o)) || []; }
  function remember(o, q) { try { var r = recent(o); r.push(q); localStorage.setItem(recentKey(o), JSON.stringify(r.slice(-30))); } catch (e) {} }
  function rules(o) {
    var L = o.lang === 'fr' ? 'French' : 'English';
    return 'You are running a short SPEAKING ' + (o.mode === 'exam' ? 'TEST' : 'PRACTICE') + ' for a Hadash Academy student. Two friendly cartoon kids talk with the student: Eli (a girl) and Joe (a boy). Speak only ' + L + '.\n' +
      'Student level: ' + o.level + (o.age ? ' (' + o.age + ')' : '') + '. Topic: ' + o.topic + '.\n' +
      (o.words && o.words.length ? 'Useful words from the book: ' + o.words.slice(0, 40).join(', ') + '.\n' : '') +
      (o.questions && o.questions.length ? 'Questions you can ask (choose and adapt): ' + o.questions.slice(0, 14).join(' | ') + '\n' : '') +
      'There will be ' + o.turns + ' questions in total. Rules:\n' +
      '- Eli and Joe take turns. Ask exactly ONE short, clear question per turn, at the student’s level.\n' +
      '- First react to the student’s last answer in a few words (warm, encouraging; do not correct grammar harshly; you may repeat the answer correctly in a natural way).\n' +
      '- If the student did not understand or said nothing, repeat the question in simpler words. If the student answers well, ask something a bit harder.\n' +
      '- Mix question types: personal questions, likes and dislikes, describing a picture or a person, and simple “why?” or “what about you?” follow-ups.\n' +
      '- VARIETY: every question must explore a DIFFERENT angle of the topic; never ask two similar questions in one session. For this session, connect the topic to these angles: ' + o.angles.join('; ') + '. Vary the question words too (what, where, when, who, how often, which, why, would you…).\n' +
      (o.avoid && o.avoid.length ? '- The student already heard these questions in earlier sessions; do NOT repeat them or ask them in other words: ' + o.avoid.join(' | ') + '\n' : '') +
      '- ' + SAFE + '\n' +
      'Reply ONLY in this format, each label on its own line:\nWHO: Eli or Joe\nSAY: what they say (maximum 2 short sentences, in ' + L + ')\nMOOD: happy (the last answer was good) or ok or help (the student struggled)\n' +
      'When I write "LAST TURN", react to the answer and say a warm goodbye, with no new question.\n' +
      'Start now: ' + (Math.random() < .5 ? 'Eli' : 'Joe') + ' says hello in a fresh way (not just “Hi, how are you?”) and asks the first question.';
  }
  function parse(t) {
    var r = { who: 'Eli', say: '', mood: 'ok' };
    t.split(/\n+/).forEach(function (l) {
      var m = l.match(/^\s*(WHO|SAY|MOOD)\s*:\s*(.*)$/i); if (!m) { if (r.say) r.say += ' ' + l.trim(); return; }
      var k = m[1].toUpperCase(), v = m[2].trim();
      if (k === 'WHO') r.who = /joe/i.test(v) ? 'Joe' : 'Eli'; else if (k === 'SAY') r.say = v; else r.mood = /happy/i.test(v) ? 'happy' : /help/i.test(v) ? 'help' : 'ok';
    });
    if (!r.say) r.say = t.replace(/^(WHO|MOOD):.*$/gim, '').trim();
    r.say = r.say.replace(/[*#_`]/g, '').trim();
    return r;
  }
  function grade(o, conv, conf) {
    var L = o.lang === 'fr' ? 'French' : 'English';
    var tr = conv.map(function (c) { return (c.who === 'Me' ? 'STUDENT' : c.who) + ': ' + c.t; }).join('\n');
    var msg = 'You are an expert ' + L + ' speaking examiner for children and teenagers (level ' + o.level + ', ' + (o.lang === 'fr' ? 'DELF Prim style' : 'Cambridge / CEFR style') + ').\n' +
      'Grade ONLY the STUDENT lines of this conversation (they come from speech recognition, so ignore spelling and punctuation).\n' +
      'Speech-recognition confidence of the student’s speech (0–1, higher = clearer pronunciation): ' + (conf == null ? 'not available' : conf.toFixed(2)) + '.' + (o.typed ? ' NOTE: the student typed the answers instead of speaking.' : '') + '\n' +
      'Give each criterion 0–5 for the level ' + o.level + ' (5 = excellent for this level, 3 = acceptable, 1 = very weak, 0 = no answer):\n' +
      'fluency (answers without long gaps, full answers, keeps the conversation going), vocabulary (range and correct words for the topic), grammar (accuracy for the level), pronunciation (use the confidence value and whether the words were recognized as real words).\n' +
      'Reply ONLY with JSON, no other text: {"fluency":n,"vocabulary":n,"grammar":n,"pronunciation":n,"comment":"one short, kind sentence for the student in simple English","teacher":"one or two sentences for the teacher in Spanish: strengths and what to practice"}\n\nCONVERSATION:\n' + tr;
    return ai(o.code, [{ role: 'user', content: msg }]).then(function (t) {
      var m = t.match(/\{[\s\S]*\}/); var j = m ? JSON.parse(m[0]) : {};
      var c = {}; ['fluency', 'vocabulary', 'grammar', 'pronunciation'].forEach(function (k) { c[k] = Math.max(0, Math.min(5, Math.round(Number(j[k]) * 2) / 2 || 0)); });
      return { crit: c, comment: String(j.comment || ''), teacher: String(j.teacher || '') };
    });
  }

  /* ---------------- conversación ---------------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function mount(root, opts) {
    var o = Object.assign({ lang: 'en', level: 'A1', topic: 'everyday life', words: [], questions: [], turns: 5, mode: 'practice', code: store('hadash-sunny-code') || '' }, opts || {});
    o.questions = shuf(o.questions); o.words = shuf(o.words); o.angles = shuf(ANGLES).slice(0, 4); o.avoid = recent(o).slice(-15);
    var ui = stage(root), msgs = [{ role: 'user', content: rules(o) }], conv = [], confs = [], turn = 0, typed = !SR, L = o.lang;
    var T = L === 'fr'
      ? { start: '▶ Commencer', speak: '🎤 Parle', stop: '⏹ J’ai fini', listening: 'Je t’écoute…', think: '…', again: 'Je n’ai rien entendu. Essaie encore !', type: 'Écris ta réponse', send: 'Envoyer', grading: 'Eli et Joe calculent ta note…', skip: 'Je ne sais pas' }
      : { start: '▶ Start', speak: '🎤 Speak', stop: '⏹ I’m done', listening: 'Listening…', think: '…', again: 'I didn’t hear you. Try again!', type: 'Type your answer', send: 'Send', grading: 'Eli and Joe are checking your answers…', skip: 'I don’t know' };
    var ctrl = root.querySelector('#ejc'), prog = root.querySelector('#ejp');
    function dots() { var h = ''; for (var i = 0; i < o.turns; i++) h += '<i class="' + (i < turn ? 'on' : '') + '"></i>'; prog.innerHTML = h; }
    return new Promise(function (resolve, reject) {
      ui.bubble(L === 'fr' ? 'Bonjour ! Nous sommes Eli et Joe. 👋' : 'Hi! We are Eli and Joe. 👋');
      ctrl.innerHTML = '<button class="ej-btn" type="button" id="ejgo">' + T.start + '</button>' + (typed ? '<p class="ej-live">' + (L === 'fr' ? 'Ce navigateur ne peut pas utiliser le micro : tu vas écrire tes réponses.' : 'This browser cannot use the microphone: you will type your answers.') + '</p>' : '');
      setTimeout(function () { ui.wave('eli'); setTimeout(function () { ui.wave('joe'); }, 500); }, 300);
      dots();
      root.querySelector('#ejgo').onclick = function () { aiTurn(); };
      function fail(e) {
        ui.bubble(e === 'code' ? 'Your student code did not work.' : e === 'device' ? 'Your code is active on another device.' : (L === 'fr' ? 'Eli et Joe ne répondent pas. Vérifie ton internet.' : 'Eli and Joe are not answering. Check your internet.') + ' <small>(' + esc(String(e && e.message || e)) + ')</small>');
        ctrl.innerHTML = '<button class="ej-btn ghost" type="button" id="ejre">↺ ' + (L === 'fr' ? 'Réessayer' : 'Try again') + '</button>';
        root.querySelector('#ejre').onclick = function () { aiTurn(); };
      }
      function aiTurn() {
        ctrl.innerHTML = '<p class="ej-live">' + T.think + '</p>'; ui.bubble('<span class="ej-live">…</span>');
        ai(o.code, msgs).then(function (t) {
          aiTurn.retried = false; msgs.push({ role: 'assistant', content: t }); var r = parse(t);
          conv.push({ who: r.who, t: r.say }); if (/\?/.test(r.say)) remember(o, r.say.slice(r.say.lastIndexOf('.', r.say.indexOf('?')) + 1).trim().slice(0, 120));
          if (r.mood === 'happy' && turn > 0) ui.cheer('eli');   // Eli aplaude cuando el niño lo hace bien
          ui.bubble('<b>' + r.who + ':</b> ' + esc(r.say));
          return say(ui, L, r.who, r.say).then(function () { if (turn >= o.turns) return finish(); studentTurn(r); });
        }).catch(function (e) {
          /* Azure rechaza (400) cuando el micrófono captó algo que su filtro no acepta (otra conversación, ruido…).
             En vez de romper el examen, se descarta esa respuesta y Eli o Joe vuelven a preguntar. */
          var last = msgs[msgs.length - 1];
          if (/400/.test(String(e)) && !aiTurn.retried && last && last.role === 'user' && msgs.length > 1) {
            aiTurn.retried = true;
            last.content = 'Student: (the answer was not clear)' + (turn >= o.turns ? '\nLAST TURN' : '\nKindly ask the same question again in simpler words.');
            if (conv.length && conv[conv.length - 1].who === 'Me') conv[conv.length - 1].t = '(answer not clear)';
            return aiTurn();
          }
          fail(e);
        });
      }
      function studentTurn(r) {
        if (typed) {
          ctrl.innerHTML = '<div class="ej-type"><input id="ejt" placeholder="' + T.type + '" autocomplete="off"><button class="ej-btn" type="button" id="ejs">' + T.send + '</button></div><button class="ej-btn ghost" type="button" id="ejk">' + T.skip + '</button>';
          var go = function (v) { answer(v, null); };
          root.querySelector('#ejs').onclick = function () { go(root.querySelector('#ejt').value.trim()); };
          root.querySelector('#ejt').onkeydown = function (e) { if (e.key === 'Enter') go(this.value.trim()); };
          root.querySelector('#ejk').onclick = function () { go(''); };
          return;
        }
        var misses = 0, cur = null;
        ctrl.innerHTML = '<button class="ej-btn" type="button" id="ejm">' + T.speak + '</button><div class="ej-live" id="ejl"></div><button class="ej-btn ghost" type="button" id="ejw">⌨️ ' + T.type + '</button><button class="ej-btn ghost" type="button" id="ejk">' + T.skip + '</button>';
        root.querySelector('#ejk').onclick = function () { answer('', null); };
        root.querySelector('#ejw').onclick = function () { cur && cur.abort && cur.abort(); typed = true; studentTurn(r); };
        var btn = root.querySelector('#ejm'), live = root.querySelector('#ejl');
        btn.onclick = listen;
        if (o.autoMic !== false) setTimeout(listen, 250);
        function listen() {
          if (S) S.cancel();
          var rec = new SR(); cur = rec; var finals = [], cf = [], interim = '', quiet = null, stopped = false;
          rec.lang = L === 'fr' ? 'fr-FR' : 'en-US'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
          btn.textContent = T.stop; btn.classList.add('rec'); live.textContent = T.listening; ui.listen(true);
          btn.onclick = function () { stopped = true; try { rec.stop(); } catch (e) {} };
          function arm(ms) { clearTimeout(quiet); quiet = setTimeout(function () { try { rec.stop(); } catch (e) {} }, ms); }
          rec.onresult = function (e) {
            interim = '';
            for (var i = e.resultIndex; i < e.results.length; i++) {
              var a = e.results[i][0];
              if (e.results[i].isFinal) { finals.push(a.transcript); if (a.confidence > 0) cf.push(a.confidence); } else interim += ' ' + a.transcript;
            }
            live.textContent = '“' + (finals.join(' ') + ' ' + interim).trim() + '”'; arm(2600);
          };
          rec.onerror = function (e) {
            if (/not-allowed|service-not-allowed|audio-capture|network|language-not-supported/.test(e.error)) {
              typed = true; o.micErr = e.error; studentTurn(r);
              var m = root.querySelector('#ejc'); if (m) m.insertAdjacentHTML('afterbegin', '<p class="ej-live">' + (L === 'fr' ? 'Le micro ne marche pas ici (' + e.error + '). Écris ta réponse.' : 'The microphone is not working here (' + e.error + '). Type your answer.') + '</p>');
            }
          };
          rec.onend = function () {
            clearTimeout(quiet); ui.listen(false); btn.classList.remove('rec'); btn.textContent = T.speak; btn.onclick = listen;
            if (typed) return;
            var t = (finals.join(' ') + ' ' + (finals.length ? '' : interim)).trim();
            if (!t) { misses++; live.textContent = T.again; if (misses >= 3) answer('', null); return; }
            cf.forEach(function (c) { confs.push(c); });
            answer(t, cf.length ? cf.reduce(function (a, b) { return a + b; }, 0) / cf.length : null);
          };
          try { rec.start(); arm(9000); } catch (e) {}
        }
      }
      function answer(t, c) {
        turn++; dots();
        conv.push({ who: 'Me', t: t || '(no answer)' });
        ui.bubble('<b>' + (L === 'fr' ? 'Moi' : 'Me') + ':</b> ' + esc(t || '…'));
        msgs.push({ role: 'user', content: (t ? 'Student: ' + t : 'Student: (no answer / did not understand)') + (turn >= o.turns ? '\nLAST TURN' : '\n(turn ' + turn + ' of ' + o.turns + ')') });
        if (msgs.length > 36) msgs.splice(1, 2);
        aiTurn();
      }
      function finish() {
        ctrl.innerHTML = '<p class="ej-live">' + T.grading + '</p>';
        var conf = confs.length ? confs.reduce(function (a, b) { return a + b; }, 0) / confs.length : null;
        var answered = conv.filter(function (c) { return c.who === 'Me' && c.t !== '(no answer)'; }).length;
        var p = answered ? grade(Object.assign({}, o, { typed: typed }), conv, conf) : Promise.resolve({ crit: { fluency: 0, vocabulary: 0, grammar: 0, pronunciation: 0 }, comment: '', teacher: 'El estudiante no contestó.' });
        p.catch(function () { return { crit: { fluency: 0, vocabulary: 0, grammar: 0, pronunciation: 0 }, comment: '', teacher: 'No se pudo calificar automáticamente: revisa la conversación.', failed: true }; })
          .then(function (g) {
            var c = g.crit, sum = c.fluency + c.vocabulary + c.grammar + c.pronunciation;
            var res = { score: Math.round(25 * sum / 20 * 2) / 2, crit: c, comment: g.comment, teacher: g.teacher, conv: conv, typed: typed, heard: conf, failed: !!g.failed };
            if (o.mode !== 'exam') showResult(res);
            ctrl.innerHTML = '';
            resolve(res);
          });
      }
      function showResult(res) {
        var names = L === 'fr' ? ['Fluidité', 'Vocabulaire', 'Grammaire', 'Prononciation'] : ['Fluency', 'Vocabulary', 'Grammar', 'Pronunciation'];
        root.querySelector('#ejr').innerHTML = '<div class="ej-res"><h3 style="margin:0 0 6px">🗣️ ' + res.score + ' / 25</h3>' +
          ['fluency', 'vocabulary', 'grammar', 'pronunciation'].map(function (k, i) { return '<div class="crit"><span>' + names[i] + '</span><span class="bar"><span style="width:' + (res.crit[k] * 20) + '%"></span></span><span>' + res.crit[k] + '/5</span></div>'; }).join('') +
          (res.comment ? '<p>💬 ' + esc(res.comment) + '</p>' : '') + '</div>';
        ui.cheer('eli'); setTimeout(function () { ui.cheer('joe'); }, 400);
      }
    });
  }
  window.EliTalk = { mount: mount, preview: function (root) { var ui = stage(root); return ui; } };
})();
