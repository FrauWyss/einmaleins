// Trainer für Schüler:innen
(function () {
  const $ = id => document.getElementById(id);
  const esc = Facts.escapeHtml;
  const CODE_KEY = 'einmaleins-code';

  const state = { code: null, me: null, settings: null, stats: {}, stufe: null, viewStufe: null, round: null };

  function fmt(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }

  // ---------------- Ansichten ----------------
  function show(view) {
    ['login', 'home', 'play', 'result'].forEach(v => $('view-' + v).classList.toggle('hidden', v !== view));
    $('btn-logout').classList.toggle('hidden', view === 'login' || view === 'play');
    window.scrollTo(0, 0);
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
      try { localStorage.setItem(CODE_KEY, state.code); } catch (e) { /* ignorieren */ }
      await loadStats();
      state.stufe = null;
      renderHome();
      show('home');
      return true;
    } catch (e) {
      $('login-error').textContent = 'Verbindung fehlgeschlagen: ' + e.message;
      return false;
    }
  }

  async function loadStats() {
    const rows = await API.studentStats(state.code);
    state.stats = {};
    for (const r of rows) state.stats[r.fact] = r;
  }

  function logout() {
    try { localStorage.removeItem(CODE_KEY); } catch (e) { /* ignorieren */ }
    state.code = null; state.me = null;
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
    const offen = aktiv.filter(st => Facts.stufeOffen(s, state.stats, st.n)).map(st => st.n);
    // Standard: höchste offene Stufe
    if (!state.stufe || !offen.includes(state.stufe)) state.stufe = offen[offen.length - 1] || null;
    if (!state.viewStufe || !aktiv.some(st => st.n === state.viewStufe)) state.viewStufe = state.stufe;

    let html = '';
    aktiv.forEach((st, i) => {
      const facts = Facts.stufeFacts(s, st.n);
      const c = counts(facts);
      const isOpen = offen.includes(st.n);
      const info = isOpen
        ? c.green + ' von ' + facts.length + ' sitzen'
        : '🔒 Öffnet sich, wenn ' + s.freischalten_ab + ' % von Stufe ' + aktiv[i - 1].n + ' sitzen';
      html += '<button class="stufe' + (st.n === state.stufe ? ' active' : '') + (isOpen ? '' : ' locked') + '" data-stufe="' + st.n + '"' + (isOpen ? '' : ' disabled') + '>' +
        '<span class="st-top"><span class="st-n">Stufe ' + st.n + '</span><span class="st-bsp">' + esc(st.beispiel) + '</span></span>' +
        '<span class="st-name">' + esc(st.name) + '</span>' +
        '<span class="progressbar">' + progressHtml(c, facts.length) + '</span>' +
        '<span class="st-info">' + info + '</span></button>';
    });
    $('stufen').innerHTML = html || '<p class="muted">Deine Lehrperson hat noch nichts freigeschaltet.</p>';
    $('stufen').querySelectorAll('button.stufe:not(.locked)').forEach(b => b.addEventListener('click', () => {
      state.stufe = +b.dataset.stufe;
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
    $('btn-start').textContent = state.stufe
      ? 'Stufe ' + state.stufe + ' üben (' + s.aufgaben_pro_runde + ' Aufgaben)'
      : 'Runde starten';

    const lim = digits => fmt(s.lesezeit + digits * s.tippzeit);
    $('rule-text').textContent = 'Eine Rechnung sitzt, wenn du sie ' + s.ziel + '-mal hintereinander richtig und schnell löst: ' +
      'einstellige Resultate in ' + lim(1) + ' Sek., zweistellige in ' + lim(2) + ' Sek.' +
      (aktiv.some(st => st.gross) ? ' Beim grossen 1⋅1 hast du ' + fmt(s.zuschlag_gross) + ' Sek. mehr.' : '') +
      (s.zuschlag_division ? ' Bei Divisionen ' + fmt(s.zuschlag_division) + ' Sek. mehr.' : '') +
      (s.leichte_reihen.length && s.abzug_leicht ? ' Die ' + s.leichte_reihen.map(r => r + 'er').join(', ').replace(/, ([^,]*)$/, ' und $1') + ' sind Merkreihen, dort hast du ' + fmt(s.abzug_leicht) + ' Sek. weniger.' : '') +
      (s.abzug_einer ? ' Mit einer 1 in der Rechnung (1 ⋅ 7, 7 : 1, 7 : 7) gibt es nichts zu rechnen: ' + fmt(Math.max(1, s.lesezeit + s.tippzeit - s.abzug_einer)) + ' Sek.' : '') +
      ' Deine Antwort wird automatisch abgeschickt, sobald du genug Ziffern getippt hast. Nicht zählen, auswendig wissen!';

    // Umschalter für die Übersicht
    $('seg-stufe').innerHTML = aktiv.map(st => '<button data-stufe="' + st.n + '" class="' + (st.n === state.viewStufe ? 'active' : '') + '">Stufe ' + st.n + '</button>').join('');
    $('seg-stufe').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      state.viewStufe = +b.dataset.stufe;
      $('seg-stufe').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      renderHeatmap();
    }));
    renderHeatmap();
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

  function startRound() {
    if (!state.stufe) return;
    const pool = poolFor($('sel-reihe').value);
    if (!pool.length) return;
    state.round = {
      pool, stufe: state.stufe, n: state.settings.aufgaben_pro_runde, i: 0, results: [], recent: [], used: {},
      retry: [], current: null, input: '', t0: 0, locked: false, correcting: false, timerId: null,
      greenBefore: new Set(Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green'))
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
    renderDots();
    startTimer(R.current.limit);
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
    stopTimer();
    const ms = Math.round(performance.now() - R.t0);
    const correct = +R.input === R.current.q.answer;
    const limit = R.current.limit;
    const fast = correct && ms <= limit * 1000;
    R.results.push({ fact: R.current.fact, flip: R.current.flip, correct, ms, fast });

    // lokale Statistik sofort nachführen (Server rechnet gleich)
    const st = state.stats[R.current.fact] || { attempts: 0, correct: 0, fast: 0, streak: 0 };
    st.attempts++; st.correct += correct ? 1 : 0; st.fast += fast ? 1 : 0;
    st.streak = fast ? st.streak + 1 : 0; st.last_correct = correct; st.last_ms = ms;
    state.stats[R.current.fact] = st;

    const box = $('answer-box');
    let wait = 650;
    if (correct && fast) {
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
    const offenVorher = Facts.activeStufen(state.settings).filter(st => Facts.stufeOffen(state.settings, state.stats, st.n)).map(st => st.n);
    const fast = R.results.filter(r => r.fast).length;
    const slow = R.results.filter(r => r.correct && !r.fast).length;
    const wrong = R.results.filter(r => !r.correct).length;
    $('res-fast').textContent = fast;
    $('res-slow').textContent = slow;
    $('res-wrong').textContent = wrong;
    const pct = R.results.length ? fast / R.results.length : 0;
    $('res-title').textContent = pct >= 0.9 ? 'Stark!' : pct >= 0.6 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!';

    const nowGreen = Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green' && !R.greenBefore.has(k));
    let msg = nowGreen.length
      ? '🎉 <b>' + nowGreen.length + '</b> ' + (nowGreen.length === 1 ? 'Rechnung sitzt' : 'Rechnungen sitzen') + ' neu: ' + nowGreen.map(k => esc(Facts.shortText(k))).join(', ')
      : '';
    $('res-new').innerHTML = msg;
    const weak = [...new Set(R.results.filter(r => !r.correct).map(r => r.fact + '|' + r.flip))];
    $('res-practice').innerHTML = weak.length
      ? '<p class="muted">Diese Rechnungen kommen bald wieder:</p><p>' + weak.map(x => { const [k, f] = x.split('|'); return '<span class="chip">' + esc(Facts.label(k, f === 'true')) + '</span>'; }).join(' ') + '</p>'
      : '';
    $('res-error').textContent = '';
    show('result');

    if (R.results.length) {
      try {
        await API.studentSubmit(state.code, R.results.map(r => ({ fact: r.fact, flip: r.flip, correct: r.correct, ms: r.ms })));
        await loadStats();
      } catch (e) {
        $('res-error').textContent = 'Speichern hat nicht geklappt: ' + e.message;
      }
    }
    // Neue Stufe freigeschaltet?
    const neu = Facts.activeStufen(state.settings).filter(st => Facts.stufeOffen(state.settings, state.stats, st.n) && !offenVorher.includes(st.n));
    if (neu.length) {
      $('res-new').innerHTML = (msg ? msg + '<br><br>' : '') + '🔓 <b>Neue Stufe offen: Stufe ' + neu[0].n + ', ' + esc(neu[0].name) + '!</b>';
    }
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
  $('btn-start').addEventListener('click', startRound);
  $('btn-again').addEventListener('click', () => { renderHome(); startRound(); });
  $('btn-home').addEventListener('click', () => { renderHome(); show('home'); });
  $('btn-abort').addEventListener('click', abortRound);
  $('keypad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); });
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
