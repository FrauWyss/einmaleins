// Trainer für Schüler:innen
(function () {
  const $ = id => document.getElementById(id);
  const esc = Facts.escapeHtml;
  const CODE_KEY = 'einmaleins-code';
  const STUFE_KEY = 'einmaleins-stufe';

  const state = {
    code: null, me: null, settings: null, stats: {}, sessions: [], kanal: {}, avatar: null,
    stufe: null, viewStufe: null, round: null, chat: null, chatTimer: null
  };

  function fmt(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }

  // ---------------- Ansichten ----------------
  function show(view) {
    ['login', 'home', 'play', 'result'].forEach(v => $('view-' + v).classList.toggle('hidden', v !== view));
    $('btn-logout').classList.toggle('hidden', view === 'login' || view === 'play');
    document.body.classList.toggle('playing', view === 'play');
    if (view !== 'home') stopChatLoop();
    window.scrollTo(0, 0);
  }

  // ---------------- Eigene Dialoge ----------------
  function modal(html, onReady) {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal">' + html + '</div>';
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.addEventListener('click', e => { if (e.target === bg) close(); });
    if (onReady) onReady(bg, close);
    return close;
  }

  // ---------------- Anmelden ----------------
  async function login(code) {
    $('login-error').textContent = '';
    try {
      const me = await API.studentLogin(code);
      if (!me) { $('login-error').textContent = 'Diesen Code gibt es nicht. Prüfe ihn nochmals.'; return false; }
      state.code = code.trim().toUpperCase();
      state.me = me;
      state.settings = Facts.withDefaults(me.settings);
      state.avatar = me.avatar || null;
      state.kanal = me.kanal || {};
      state.chat = null;
      try { localStorage.setItem(CODE_KEY, state.code); } catch (e) { /* ignorieren */ }
      await loadStats();
      await loadSessions();
      state.stufe = null;
      renderHome();
      show('home');
      if (!state.avatar) openAvatarEditor(true);
      return true;
    } catch (e) {
      $('login-error').textContent = 'Verbindung fehlgeschlagen: ' + e.message;
      return false;
    }
  }

  // Freigeschaltete Stufen können sich ändern: Einstellungen neu laden
  async function refreshSettings() {
    try {
      const me = await API.studentLogin(state.code);
      if (me) { state.me = me; state.settings = Facts.withDefaults(me.settings); }
    } catch (e) { /* offline: alte Einstellungen behalten */ }
  }

  async function loadSessions() {
    try { state.sessions = await API.studentSessions(state.code); } catch (e) { state.sessions = []; }
  }

  // Speichert Avatar bzw. Kanal im Profil; gibt eine Fehlermeldung zurück oder null
  async function saveProfile(avatar, kanal) {
    try {
      const ok = await API.studentSaveProfile(state.code, avatar || null, kanal || null);
      return ok === false ? 'Profil nicht gefunden.' : null;
    } catch (e) {
      console.error('Profil speichern', e);
      return e.message || String(e);
    }
  }

  async function loadStats() {
    const rows = await API.studentStats(state.code);
    state.stats = {};
    for (const r of rows) state.stats[r.fact] = r;
  }

  function logout() {
    try { localStorage.removeItem(CODE_KEY); } catch (e) { /* ignorieren */ }
    state.code = null; state.me = null; state.chat = null;
    stopChatLoop();
    $('inp-code').value = '';
    show('login');
  }

  // ---------------- Startseite ----------------
  function counts(facts) {
    const c = { green: 0, orange: 0, red: 0, none: 0 };
    for (const k of facts) c[Facts.status(state.stats[k], state.settings.ziel)]++;
    return c;
  }

  function progressHtml(c, total) {
    total = total || 1;
    return '<div style="width:' + (c.green / total * 100) + '%;background:var(--green)"></div>' +
      '<div style="width:' + (c.orange / total * 100) + '%;background:var(--orange)"></div>' +
      '<div style="width:' + (c.red / total * 100) + '%;background:var(--red)"></div>';
  }

  function renderHome() {
    const s = state.settings;
    $('hello').textContent = 'Hallo ' + state.me.nickname + '!';
    $('class-name').textContent = 'Klasse ' + state.me.class_name;

    const aktiv = Facts.activeStufen(s);
    const offen = aktiv.map(st => st.n);
    // Standard: zuletzt geübte Stufe, sonst die erste freigeschaltete
    if (!state.stufe) { try { state.stufe = +localStorage.getItem(STUFE_KEY) || null; } catch (e) { /* ignorieren */ } }
    if (!state.stufe || !offen.includes(state.stufe)) state.stufe = offen[0] || null;
    if (!state.viewStufe || !offen.includes(state.viewStufe)) state.viewStufe = state.stufe;

    let html = '';
    aktiv.forEach(st => {
      const facts = Facts.stufeFacts(s, st.n);
      const c = counts(facts);
      const info = c.green + ' von ' + facts.length + ' sitzen';
      html += '<button class="stufe' + (st.n === state.stufe ? ' active' : '') + '" data-stufe="' + st.n + '">' +
        '<span class="st-n">Stufe ' + st.n + '</span>' +
        '<span class="st-name">' + esc(st.name) + '</span>' +
        '<span class="progressbar">' + progressHtml(c, facts.length) + '</span>' +
        '<span class="st-info">' + info + '</span></button>';
    });
    $('stufen').innerHTML = html || '<p class="muted">Deine Lehrperson hat im Moment keine Stufe freigeschaltet.</p>';
    $('stufen').querySelectorAll('button.stufe').forEach(b => b.addEventListener('click', () => {
      state.stufe = +b.dataset.stufe;
      try { localStorage.setItem(STUFE_KEY, state.stufe); } catch (e) { /* ignorieren */ }
      state.viewStufe = state.stufe;
      renderHome();
    }));

    // Auswahl der Reihe innerhalb der Stufe
    const sel = $('sel-reihe');
    const old = sel.value;
    let opts = '<option value="alle">Alles gemischt (empfohlen)</option>';
    if (state.stufe) {
      const st = Facts.STUFEN[state.stufe - 1];
      const reihen = s.reihen.filter(r => (st.gross ? r > 10 : r <= 10)).sort((a, b) => a - b);
      for (const r of reihen) opts += '<option value="' + r + '">Nur die ' + r + 'er-Reihe</option>';
    }
    sel.innerHTML = opts;
    if ([...sel.options].some(o => o.value === old)) sel.value = old;
    $('btn-start').disabled = !state.stufe;
    $('btn-offline').disabled = !state.stufe;
    if (state.stufe) {
      const schwer = Facts.stufeFacts(s, state.stufe).filter(k => ['red', 'orange'].includes(Facts.status(state.stats[k], s.ziel))).length;
      $('offline-hint').textContent = schwer
        ? 'Offline übst du in Ruhe deine ' + schwer + ' schwierigen Rechnungen aus Stufe ' + state.stufe + '. Das zählt nicht für grün, es geht aber auch nichts verloren.'
        : 'Offline übst du in Ruhe, ohne Zeit. Das zählt nicht für grün, es geht aber auch nichts verloren.';
    }
    $('btn-start').querySelector('.m-sub').textContent = state.stufe
      ? 'Stufe ' + state.stufe + ', mit Zeit, zählt für grün'
      : 'live, mit Zeit, zählt für grün';

    // Erklärung (nur aufgeklappt sichtbar)
    const lim = digits => fmt(s.lesezeit + digits * s.tippzeit);
    const leicht = s.leichte_reihen.map(r => r + 'er').join(', ').replace(/, ([^,]*)$/, ' und $1');
    $('explain-body').innerHTML =
      '<p>Jedes Feld ist eine Rechnung. Die Farbe zeigt, wie gut du sie schon auswendig kannst:</p><ul>' +
      '<li><b>Grün:</b> Sitzt! Du hast sie ' + s.ziel + '-mal hintereinander richtig und schnell gelöst.</li>' +
      '<li><b>Orange:</b> Richtig, aber noch zu langsam oder noch nicht oft genug.</li>' +
      '<li><b>Rot:</b> Beim letzten Mal falsch. Diese Rechnungen kommen öfter dran.</li>' +
      '<li><b>Grau:</b> Noch nicht geübt.</li></ul>' +
      '<p><b>Wie schnell ist schnell?</b> Einstellige Resultate in ' + lim(1) + ' Sek., zweistellige in ' + lim(2) + ' Sek.' +
      (s.zuschlag_gross ? ' Beim grossen 1⋅1 hast du ' + fmt(s.zuschlag_gross) + ' Sek. mehr.' : '') +
      (s.zuschlag_division ? ' Beim Dividieren ' + fmt(s.zuschlag_division) + ' Sek. mehr.' : '') +
      (s.leichte_reihen.length && s.abzug_leicht ? ' Bei den ' + leicht + ' hast du ' + fmt(s.abzug_leicht) + ' Sek. weniger.' : '') +
      (s.abzug_einer ? ' Mit einer 1 in der Rechnung (1 ⋅ 7, 7 : 7) hast du ' + fmt(Math.max(1, s.lesezeit + s.tippzeit - s.abzug_einer)) + ' Sek.' : '') +
      '</p><p>Deine Antwort wird automatisch abgeschickt, sobald du genug Ziffern getippt hast. Nicht zählen, auswendig wissen! 💪</p>';

    // Umschalter für die Übersicht
    $('seg-stufe').innerHTML = aktiv.map(st => '<button data-stufe="' + st.n + '" class="' + (st.n === state.viewStufe ? 'active' : '') + '">Stufe ' + st.n + '</button>').join('');
    $('seg-stufe').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      state.viewStufe = +b.dataset.stufe;
      $('seg-stufe').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      renderHeatmap();
    }));
    renderHeatmap();
    renderKanal();
  }

  // ---------------- Dein Kanal ----------------
  function kanalState() {
    return Kanal.compute(state.settings, state.stats, state.sessions, state.kanal);
  }

  function renderKanal() {
    const c = kanalState();
    // neu freigeschaltete Gegenstände merken
    if (c.neu.length) {
      state.kanal = Object.assign({}, state.kanal, { got: c.got });
      saveProfile(null, state.kanal);
    }
    if (!state.chat) state.chat = Kanal.startChat(c);
    Kanal.phone($('kanal-phone'), {
      nickname: state.me.nickname, followers: c.followers, viewers: c.viewers, live: c.live,
      owned: c.owned, warn: c.warn, led: state.kanal.led, avatar: state.avatar, chat: state.chat
    });
    const ziel = 3;
    $('kanal-week').innerHTML = (c.wocheTage >= ziel ? '🔥 Wochenziel geschafft: ' : '🔴 Live-Tage diese Woche: ') +
      '<b>' + c.wocheTage + ' von ' + ziel + '</b>';
    startChatLoop();
  }

  function startChatLoop() {
    stopChatLoop();
    state.chatTimer = setInterval(() => {
      if ($('view-home').classList.contains('hidden')) return;
      const m = Kanal.randomPositiv();
      state.chat = (state.chat || []).concat(m).slice(-5);
      Kanal.pushChat($('kanal-phone'), m);
    }, 6000);
  }
  function stopChatLoop() { if (state.chatTimer) { clearInterval(state.chatTimer); state.chatTimer = null; } }

  // ---------------- Avatar-Editor ----------------
  function openAvatarEditor(first) {
    const A = Kanal.AVATAR_OPTIONEN;
    let av = Object.assign({}, Kanal.DEFAULT_AVATAR, state.avatar || {});
    modal(
      '<h2>' + (first ? 'Willkommen! Gestalte deinen Avatar' : 'Dein Avatar') + '</h2>' +
      (first ? '<p class="muted">Das bist du in deinem Kanal <b>@' + esc(Kanal.kanalName(state.me.nickname)) + '</b>. Du kannst es später jederzeit ändern.</p>' : '') +
      '<div class="av-wrap"><div id="av-prev"></div><div>' +
      '<div class="av-row"><b>Hautfarbe</b><div class="swatches" data-k="haut">' + A.haut.map(c => '<button class="swatch" data-v="' + c + '" style="background:' + c + '"></button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Frisur</b><div class="chips" data-k="frisur">' + A.frisur.map(f => '<button data-v="' + f + '">' + Kanal.AVATAR_NAMEN[f] + '</button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Haarfarbe</b><div class="swatches" data-k="haar">' + A.haar.map(c => '<button class="swatch" data-v="' + c + '" style="background:' + c + '"></button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Hoodie</b><div class="swatches" data-k="farbe">' + A.farbe.map(c => '<button class="swatch" data-v="' + c + '" style="background:' + c + '"></button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Brille</b><div class="chips" data-k="brille"><button data-v="false">ohne</button><button data-v="true">mit</button></div></div>' +
      '</div></div>' +
      '<div class="row end" style="margin-top:1rem">' + (first ? '' : '<button class="ghost" id="av-cancel">Abbrechen</button>') + '<button class="cta" id="av-save">Speichern</button></div>',
      (bg, close) => {
        const draw = () => {
          bg.querySelector('#av-prev').innerHTML = Kanal.avatarPreview(av);
          bg.querySelectorAll('[data-k]').forEach(g => g.querySelectorAll('button').forEach(b => {
            b.classList.toggle('on', String(av[g.dataset.k]) === b.dataset.v);
          }));
        };
        bg.querySelectorAll('[data-k] button').forEach(b => b.addEventListener('click', () => {
          const k = b.parentElement.dataset.k;
          av[k] = k === 'brille' ? b.dataset.v === 'true' : b.dataset.v;
          draw();
        }));
        if (!first) bg.querySelector('#av-cancel').addEventListener('click', close);
        bg.querySelector('#av-save').addEventListener('click', async () => {
          const btn = bg.querySelector('#av-save');
          btn.disabled = true;
          const err = await saveProfile(av, null);
          btn.disabled = false;
          state.avatar = av;
          if (err) {
            let p = bg.querySelector('.av-err');
            if (!p) { p = document.createElement('p'); p.className = 'error av-err'; btn.parentElement.before(p); }
            p.textContent = 'Der Avatar konnte nicht gespeichert werden. Bitte sag es deiner Lehrperson. (' + err + ')';
            return;
          }
          close();
          renderKanal();
        });
        draw();
      });
  }

  // ---------------- Mein Setup ----------------
  function openSetup() {
    const c = kanalState();
    const hidden = new Set(state.kanal.hidden || []);
    const name = Kanal.kanalName(state.me.nickname);
    const STUFEN_TITEL = { 1: 'Stufe 1, Kleines 1⋅1: Basics', 2: 'Stufe 2, Kleines 1⋅1 dividieren: Style', 3: 'Stufe 3, Grosses 1⋅1: Profi', 4: 'Stufe 4, Grosses 1⋅1 dividieren: Legende' };
    let html = '<div class="row"><h2 class="grow" style="margin:0">Mein Setup</h2><button class="ghost" id="inv-close">Schliessen ✕</button></div>' +
      '<p class="muted small">Jede komplett grüne Reihe schaltet einen Gegenstand frei. Freigeschaltete kannst du ein- und ausschalten.</p>' +
      '<div class="av-row"><b>LED-Farbe</b><div class="swatches led-colors" data-k="led">' +
      ['#8b6cff', '#ff6cb5', '#38bdf8', '#34d399', '#fbbf24', '#f87171', '#ffffff'].map(col => '<button class="swatch' + ((state.kanal.led || '#8b6cff') === col ? ' on' : '') + '" data-v="' + col + '" style="background:' + col + '"></button>').join('') + '</div></div>';
    for (const n of [1, 2, 3, 4]) {
      html += '<div class="inv-stufe"><h3>' + STUFEN_TITEL[n] + '</h3><div class="inv-grid">';
      for (const it of Kanal.ITEMS.filter(x => x.stufe === n)) {
        const st = c.status[it.id];
        const reiheOk = state.settings.reihen.includes(it.reihe);
        let info;
        if (st === 'aktiv') info = 'freigeschaltet';
        else if (st === 'kaputt') info = '⚠️ Mach die ' + it.reihe + 'er-Reihe wieder grün';
        else info = reiheOk ? '🔒 ' + it.reihe + 'er-Reihe in Stufe ' + n + ' grün' : '🔒 im Moment nicht verfügbar';
        html += '<div class="inv-item ' + st + '"><div class="inv-icon">' + Kanal.itemIcon(it.id, { led: state.kanal.led, name }) + '</div>' +
          '<div class="inv-text"><b>' + esc(it.name) + '</b><span>' + esc(info) + '</span></div>' +
          (st !== 'gesperrt' ? '<label class="switch"><input type="checkbox" data-id="' + it.id + '"' + (hidden.has(it.id) ? '' : ' checked') + '><i></i></label>' : '') +
          '</div>';
      }
      html += '</div></div>';
    }
    modal(html, (bg, close) => {
      bg.querySelector('#inv-close').addEventListener('click', close);
      bg.querySelectorAll('.switch input').forEach(inp => inp.addEventListener('change', () => {
        const h = new Set(state.kanal.hidden || []);
        if (inp.checked) h.delete(inp.dataset.id); else h.add(inp.dataset.id);
        state.kanal = Object.assign({}, state.kanal, { hidden: [...h] });
        renderKanal();
        saveProfile(null, state.kanal);
      }));
      bg.querySelectorAll('[data-k="led"] button').forEach(b => b.addEventListener('click', () => {
        bg.querySelectorAll('[data-k="led"] button').forEach(x => x.classList.toggle('on', x === b));
        state.kanal = Object.assign({}, state.kanal, { led: b.dataset.v });
        renderKanal();
        saveProfile(null, state.kanal);
      }));
    });
  }

  function renderHeatmap() {
    const n = state.viewStufe;
    if (!n) { $('home-heatmap').innerHTML = ''; return; }
    const st = Facts.STUFEN[n - 1];
    const reihen = state.settings.reihen.filter(r => (st.gross ? r > 10 : r <= 10));
    Heatmap.render($('home-heatmap'), reihen, st.op, k => {
      const s = Facts.status(state.stats[k], state.settings.ziel);
      const { reihe, faktor } = Facts.parse(k);
      const tip = st.op === 'm' ? Facts.label(k) : Facts.label(k, false) + '<br>' + Facts.label(k, true);
      return { cls: s, text: reihe * faktor, tip: '<b>' + tip + '</b><br>' + Facts.STATUS_TEXT[s] };
    });
  }

  // ---------------- Runde ----------------
  const WEIGHT = { none: 4, red: 7, orange: 3, green: 0.4 };

  function poolFor(choice) {
    const facts = Facts.stufeFacts(state.settings, state.stufe);
    if (choice === 'alle') return facts;
    return facts.filter(k => Facts.parse(k).reihe === +choice);
  }

  function pick(pool, recent, used) {
    let sum = 0;
    const w = pool.map(k => {
      if (recent.includes(k) && pool.length > 3) return 0;
      if ((used[k] || 0) >= 2 && pool.length > 10) return 0;
      const x = WEIGHT[Facts.status(state.stats[k], state.settings.ziel)];
      sum += x; return x;
    });
    if (sum === 0) return pool[Math.floor(Math.random() * pool.length)];
    let r = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  // Offline: vor allem die schwierigen Rechnungen (rot, dann orange, dann noch nicht geübt)
  function offlinePool(all) {
    const st = k => Facts.status(state.stats[k], state.settings.ziel);
    let pool = all.filter(k => st(k) === 'red' || st(k) === 'orange');
    if (pool.length < 6) pool = pool.concat(all.filter(k => st(k) === 'none').slice(0, 10 - pool.length));
    return pool.length ? pool : all;
  }

  function startRound(offline) {
    offline = offline === true;
    if (!state.stufe) return;
    let pool = poolFor($('sel-reihe').value);
    if (!pool.length) return;
    if (offline) pool = offlinePool(pool);
    state.lastOffline = offline;
    $('offline-badge').classList.toggle('hidden', !offline);
    document.querySelector('.card.play').classList.toggle('offline', offline);
    state.round = {
      offline, pool, stufe: state.stufe, n: state.settings.aufgaben_pro_runde, i: 0, results: [], recent: [], used: {},
      retry: [], current: null, input: '', t0: 0, locked: false, correcting: false, timerId: null,
      greenBefore: new Set(Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green')),
      kanalBefore: kanalState()
    };
    renderDots();
    show('play');
    nextQuestion();
  }

  function nextQuestion() {
    const R = state.round;
    if (R.i >= R.n) return finishRound();
    // Falsch gelöste Rechnungen kommen 4 Aufgaben später nochmals
    let k = null;
    const due = R.retry.findIndex(x => x.at <= R.i);
    if (due >= 0) { k = R.retry[due].fact; R.retry.splice(due, 1); }
    else k = pick(R.pool, R.recent, R.used);
    R.recent = [k].concat(R.recent).slice(0, 2);
    R.used[k] = (R.used[k] || 0) + 1;
    const flip = Math.random() < 0.5;
    const q = Facts.question(k, flip);
    R.current = { fact: k, flip, q, limit: Facts.zeitlimit(k, state.settings, flip) };
    R.input = '';
    R.locked = false;
    R.correcting = false;
    $('question').textContent = q.text;
    $('answer-box').textContent = '';
    $('answer-box').className = 'answer-box';
    $('feedback').textContent = '';
    $('play-count').textContent = (R.i + 1) + ' / ' + R.n;
    const old = document.querySelector('.play .tipp'); if (old) old.remove();
    renderDots();
    if (!R.offline) startTimer(R.current.limit);
    R.t0 = performance.now();
  }

  function startTimer(sec) {
    const timer = $('timer'), bar = $('timer-bar');
    timer.classList.remove('over');
    bar.style.transition = 'none';
    bar.style.transform = 'scaleX(1)';
    void bar.offsetWidth;
    bar.style.transition = 'transform ' + sec + 's linear';
    bar.style.transform = 'scaleX(0)';
    clearTimeout(state.round.timerId);
    state.round.timerId = setTimeout(() => {
      timer.classList.add('over');
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(1)';
      if (!state.round.locked && !state.round.correcting) $('feedback').textContent = 'Zeit vorbei, aber lös die Rechnung trotzdem.';
    }, sec * 1000);
  }

  function stopTimer() {
    clearTimeout(state.round.timerId);
    const bar = $('timer-bar');
    const w = getComputedStyle(bar).transform;
    bar.style.transition = 'none';
    bar.style.transform = w === 'none' ? 'scaleX(1)' : w;
  }

  function press(k) {
    const R = state.round;
    if (!R || R.locked) return;
    if (k === 'del') R.input = R.input.slice(0, -1);
    else if (k === 'ok') return R.correcting ? checkCorrection() : submitAnswer();
    else if (R.input.length < 4) R.input += k;
    $('answer-box').textContent = R.input;
    // automatisch abschicken, sobald so viele Ziffern wie im Resultat getippt sind
    if (k !== 'del' && R.input.length >= String(R.current.q.answer).length) {
      if (R.correcting) checkCorrection(); else submitAnswer();
    }
  }

  // Nach einem Fehler: richtige Lösung selbst eintippen, dann geht es weiter
  function checkCorrection() {
    const R = state.round;
    if (!R.input) return;
    if (+R.input === R.current.q.answer) {
      R.correcting = false;
      R.locked = true;
      $('answer-box').className = 'answer-box ok';
      $('feedback').textContent = '✓ Genau, ' + R.current.q.text + ' = ' + R.current.q.answer;
      setTimeout(nextQuestion, 700);
    } else {
      R.input = '';
      const box = $('answer-box');
      box.textContent = '';
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    }
  }

  function submitAnswer() {
    const R = state.round;
    if (!R.input) return;
    R.locked = true;
    if (!R.offline) stopTimer();
    const ms = Math.round(performance.now() - R.t0);
    const correct = +R.input === R.current.q.answer;
    const limit = R.current.limit;
    // offline zählt jede richtige Antwort, Zeit spielt keine Rolle
    const fast = correct && (R.offline || ms <= limit * 1000);
    R.results.push({ fact: R.current.fact, flip: R.current.flip, correct, ms, fast });

    // lokale Statistik sofort nachführen (Server rechnet gleich); offline wird nichts verändert
    if (!R.offline) {
      const st = state.stats[R.current.fact] || { attempts: 0, correct: 0, fast: 0, streak: 0 };
      st.attempts++; st.correct += correct ? 1 : 0; st.fast += fast ? 1 : 0;
      st.streak = fast ? st.streak + 1 : 0; st.last_correct = correct; st.last_ms = ms;
      state.stats[R.current.fact] = st;
    }

    const box = $('answer-box');
    let wait = 650;
    if (correct && R.offline) {
      box.className = 'answer-box ok';
      $('feedback').textContent = ['✓ Richtig!', '✓ Genau!', '✓ Super!', '✓ Stimmt!'][R.i % 4];
      wait = 800;
    } else if (correct && fast) {
      box.className = 'answer-box ok';
      $('feedback').textContent = '✓ Super!';
    } else if (correct) {
      box.className = 'answer-box ok';
      $('feedback').textContent = '✓ Richtig, aber noch zu langsam (' + fmt(ms / 1000) + ' statt ' + fmt(limit) + ' Sek.)';
      wait = 1300;
    } else {
      // Fehler: Feld sofort leeren, Lösung zeigen, richtig abtippen lassen
      if (!R.retry.some(x => x.fact === R.current.fact)) R.retry.push({ fact: R.current.fact, at: R.i + 4 });
      R.i++;
      renderDots();
      R.correcting = true;
      R.locked = false;
      R.input = '';
      box.textContent = '';
      box.className = 'answer-box wrong';
      $('feedback').innerHTML = '✗ Richtig ist <b>' + esc(R.current.q.text + ' = ' + R.current.q.answer) + '</b>. Tippe es ein.';
      if (R.offline) {
        // Rechentipp zeigen und die Rechnung früher wiederholen
        const t = document.createElement('div');
        t.className = 'tipp';
        t.textContent = '💡 ' + Facts.tipp(R.current.fact, R.current.flip);
        $('feedback').after(t);
        const r = R.retry.find(x => x.fact === R.current.fact); if (r) r.at = R.i + 2;
      }
      return;
    }
    R.i++;
    renderDots();
    setTimeout(nextQuestion, wait);
  }

  function renderDots() {
    const R = state.round;
    let html = '';
    for (let i = 0; i < R.n; i++) {
      const r = R.results[i];
      const cls = r ? (r.fast ? 'green' : r.correct ? 'orange' : 'red') : '';
      html += '<span class="' + cls + (i === R.results.length && !R.locked && !R.correcting ? ' now' : '') + '"></span>';
    }
    $('dots').innerHTML = html;
  }

  async function finishRound() {
    const R = state.round;
    clearTimeout(R.timerId);
    if (R.offline) return finishOffline();
    $('lbl-fast').textContent = 'richtig und schnell';
    $('stat-slow').classList.remove('hidden');
    document.querySelector('#view-result .stats-row').classList.remove('zwei');
    const fast = R.results.filter(r => r.fast).length;
    const slow = R.results.filter(r => r.correct && !r.fast).length;
    const wrong = R.results.filter(r => !r.correct).length;
    $('res-fast').textContent = fast;
    $('res-slow').textContent = slow;
    $('res-wrong').textContent = wrong;
    const pct = R.results.length ? fast / R.results.length : 0;
    $('res-title').textContent = pct >= 0.9 ? 'Stark!' : pct >= 0.6 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!';

    const nowGreen = Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green' && !R.greenBefore.has(k));
    const msg = nowGreen.length
      ? '🎉 <b>' + nowGreen.length + '</b> ' + (nowGreen.length === 1 ? 'Rechnung sitzt' : 'Rechnungen sitzen') + ' neu: ' + nowGreen.map(k => esc(Facts.shortText(k))).join(', ')
      : '';
    $('res-new').innerHTML = msg;
    const weak = [...new Set(R.results.filter(r => !r.correct).map(r => r.fact + '|' + r.flip))];
    $('res-practice').innerHTML = weak.length
      ? '<p class="muted">Diese Rechnungen kommen bald wieder:</p><p>' + weak.map(x => { const [k, f] = x.split('|'); return '<span class="chip">' + esc(Facts.label(k, f === 'true')) + '</span>'; }).join(' ') + '</p>'
      : '';
    $('res-error').textContent = '';
    show('result');

    $('recap').innerHTML = '';
    if (R.results.length) {
      try {
        await API.studentSubmit(state.code, R.results.map(r => ({ fact: r.fact, flip: r.flip, correct: r.correct, ms: r.ms })));
        await loadStats();
        await loadSessions();
      } catch (e) {
        $('res-error').textContent = 'Speichern hat nicht geklappt: ' + e.message;
      }
    }
    // Stream-Recap
    const c0 = R.kanalBefore, c1 = kanalState();
    const diff = c1.followers - c0.followers;
    const neueItems = c1.neu.map(id => Kanal.ITEMS.find(x => x.id === id).name);
    const verloren = [...R.greenBefore].filter(k => Facts.status(state.stats[k], state.settings.ziel) !== 'green').length;
    const nowGreenAfter = Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green' && !R.greenBefore.has(k));
    $('recap').innerHTML =
      '<div class="recap-av">' + Kanal.avatarHead(state.avatar || Kanal.DEFAULT_AVATAR) + '</div>' +
      '<div class="grow"><div class="muted small">@' + esc(Kanal.kanalName(state.me.nickname)) + ', Stream-Recap</div>' +
      '<b class="big ' + (diff >= 0 ? 'plus' : 'minus') + '">' + (diff >= 0 ? '+' : '−') + Kanal.fmtFollower(Math.abs(diff)) + ' Follower</b>' +
      (c1.titel !== c0.titel ? '<div>🎉 Du bist jetzt <b>' + esc(c1.titel) + '</b>!</div>' : '') +
      (neueItems.length ? '<div>🎁 Neu im Setup: <b>' + esc(neueItems.join(', ')) + '</b></div>' : '') +
      (diff < 0 ? '<div class="small muted">Ein paar Leute machen Pause. Mach die Rechnungen wieder grün, dann kommen sie zurück 💜</div>' : '') +
      (diff === 0 ? '<div class="small muted">Alles grün gehalten, deine Community bleibt dir treu 💜 Neue Follower gibt es für neue grüne Rechnungen.</div>' : '') +
      '</div>';
    if (c1.neu.length) { state.kanal = Object.assign({}, state.kanal, { got: c1.got }); saveProfile(null, state.kanal); }
    state.chat = Kanal.recapChat({
      neuGruen: nowGreenAfter.map(k => Facts.shortText(k)), neueItems,
      neuerTitel: c1.titel !== c0.titel && c1.followers > c0.followers ? c1.titel : null,
      verloren, wocheTage: c1.wocheTage,
      richtig: R.results.filter(r => r.correct).length, aufgaben: R.results.length
    });
    state.round = null;
  }

  function finishOffline() {
    const R = state.round;
    const ok = R.results.filter(r => r.correct).length;
    const wrong = R.results.length - ok;
    $('res-title').textContent = '🌙 Offline-Training geschafft!';
    $('res-fast').textContent = ok;
    $('lbl-fast').textContent = 'richtig';
    $('stat-slow').classList.add('hidden');
    document.querySelector('#view-result .stats-row').classList.add('zwei');
    $('res-wrong').textContent = wrong;
    $('recap').innerHTML =
      '<div class="recap-av">' + Kanal.avatarHead(state.avatar || Kanal.DEFAULT_AVATAR) + '</div>' +
      '<div class="grow"><div class="muted small">@' + esc(Kanal.kanalName(state.me.nickname)) + ', offline</div>' +
      '<div>Offline übst du in Ruhe, ohne Zeit. Das zählt nicht für grün, aber es geht auch nichts verloren. ' +
      'Wenn du dich sicher fühlst, geh <b>live</b> und zeig es deiner Community! 🔴</div></div>';
    const weak = [...new Set(R.results.filter(r => !r.correct).map(r => r.fact + '|' + r.flip))];
    $('res-new').innerHTML = '';
    $('res-practice').innerHTML = weak.length
      ? '<p class="muted">Diese Rechnungen haben dir noch Mühe gemacht:</p><p>' + weak.map(x => { const [k, f] = x.split('|'); return '<span class="chip">' + esc(Facts.label(k, f === 'true')) + '</span>'; }).join(' ') + '</p>'
      : '';
    $('res-error').textContent = '';
    state.chat = [
      { user: 'lena.rechnet', color: '#ff9ad5', text: 'offline geübt? 💪 respekt' },
      { user: 'zahlenfan_07', color: '#6ee7ff', text: 'wir warten auf den nächsten Live-Stream 👀' },
      { user: 'mo_math', color: '#ffd36b', text: 'Übung macht den Profi 🚀' }
    ];
    show('result');
    state.round = null;
  }

  function abortRound() {
    const R = state.round;
    if (!R) return;
    if (R.results.length === 0) { clearTimeout(R.timerId); state.round = null; renderHome(); show('home'); return; }
    R.n = R.results.length;
    finishRound();
  }

  // ---------------- Ereignisse ----------------
  $('form-login').addEventListener('submit', e => { e.preventDefault(); login($('inp-code').value); });
  $('btn-logout').addEventListener('click', logout);
  $('btn-start').addEventListener('click', () => startRound(false));
  $('btn-offline').addEventListener('click', () => startRound(true));
  $('btn-avatar').addEventListener('click', () => openAvatarEditor(false));
  $('btn-setup').addEventListener('click', openSetup);
  $('btn-again').addEventListener('click', async () => { await refreshSettings(); renderHome(); startRound(state.lastOffline); });
  $('btn-home').addEventListener('click', async () => { await refreshSettings(); renderHome(); show('home'); });
  $('btn-abort').addEventListener('click', abortRound);
  // Tasten reagieren sofort beim Berühren (pointerdown), nicht erst beim Loslassen.
  // So gehen auf dem iPad keine schnellen Tipper verloren.
  const keypad = $('keypad');
  keypad.addEventListener('pointerdown', e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    b.classList.add('pressed');
    setTimeout(() => b.classList.remove('pressed'), 120);
    press(b.dataset.k);
  });
  // Klick-Ereignisse ignorieren (sonst würde doppelt gezählt); Tastatur-Enter auf Knöpfen verhindern
  keypad.addEventListener('click', e => e.preventDefault());
  keypad.addEventListener('contextmenu', e => e.preventDefault());
  // Während dem Üben: kein Scrollen und kein Zoomen
  document.addEventListener('touchmove', e => {
    if (document.body.classList.contains('playing')) e.preventDefault();
  }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => {
    if (document.body.classList.contains('playing')) e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    if (!state.round || $('view-play').classList.contains('hidden')) return;
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'Enter') press('ok');
    else return;
    e.preventDefault();
  });

  // ---------------- Start ----------------
  const cfg = window.APP_CONFIG || {};
  if (cfg.APP_NAME) { $('app-name').textContent = cfg.APP_NAME; document.title = cfg.APP_NAME; }
  if (API.DEMO) { $('demo-badge').classList.remove('hidden'); $('demo-hint').classList.remove('hidden'); }
  let startCode = null;
  try { startCode = localStorage.getItem(CODE_KEY); } catch (e) { /* ignorieren */ }
  if (startCode) { $('inp-code').value = startCode; login(startCode).then(ok => { if (!ok) show('login'); }); }
  else show('login');
})();
