// Ansicht für Lehrpersonen
(function () {
  const $ = id => document.getElementById(id);
  const esc = Facts.escapeHtml;

  // ---------------- Eigene Dialoge (statt Browser-Fenster, die manche Browser blockieren) ----------------
  function dialog({ title, text, input, value, ok, danger, cancel = true }) {
    return new Promise(resolve => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = '<div class="modal" style="max-width:440px">' +
        '<h2>' + esc(title || '') + '</h2>' +
        (text ? '<p class="muted">' + esc(text) + '</p>' : '') +
        (input ? '<input type="text" id="dlg-input" maxlength="60" value="' + esc(value || '') + '">' : '') +
        '<div class="row end" style="margin-top:1rem">' +
        (cancel ? '<button class="ghost" id="dlg-cancel">Abbrechen</button>' : '') +
        '<button id="dlg-ok" class="' + (danger ? 'danger' : '') + '">' + esc(ok || 'OK') + '</button></div></div>';
      document.body.appendChild(bg);
      const inp = bg.querySelector('#dlg-input');
      const done = v => { bg.remove(); resolve(v); };
      bg.querySelector('#dlg-ok').addEventListener('click', () => done(input ? inp.value : true));
      if (cancel) bg.querySelector('#dlg-cancel').addEventListener('click', () => done(input ? null : false));
      if (inp) {
        inp.focus(); inp.select();
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape' && cancel) done(null); });
      } else bg.querySelector('#dlg-ok').focus();
    });
  }
  const ask = (title, text, value) => dialog({ title, text, input: true, value, ok: 'OK' });
  const sure = (title, text, ok) => dialog({ title, text, ok: ok || 'Löschen', danger: true });
  const showError = (e) => dialog({ title: 'Hat nicht geklappt', text: (e && e.message) || String(e), ok: 'OK', cancel: false });

  const state = {
    classes: [], cls: null, students: [], stats: [], sessions: [],
    byStudent: {}, viewKat: null, viewBereich: null, tab: 'overview', signUp: false
  };

  // ---------------- Anmeldung ----------------
  function showApp(user) {
    $('view-login').classList.toggle('hidden', !!user);
    $('view-app').classList.toggle('hidden', !user);
    $('btn-logout').classList.toggle('hidden', !user);
    $('user-mail').textContent = user ? user.email : '';
  }

  $('toggle-auth').addEventListener('click', e => {
    e.preventDefault();
    state.signUp = !state.signUp;
    $('auth-title').textContent = state.signUp ? 'Konto erstellen' : 'Anmelden';
    $('btn-auth').textContent = state.signUp ? 'Konto erstellen' : 'Anmelden';
    $('toggle-auth').textContent = state.signUp ? 'Schon ein Konto? Anmelden' : 'Noch kein Konto? Konto erstellen';
    $('inp-pw').autocomplete = state.signUp ? 'new-password' : 'current-password';
  });

  $('form-auth').addEventListener('submit', async e => {
    e.preventDefault();
    $('auth-error').textContent = '';
    const mail = $('inp-mail').value.trim(), pw = $('inp-pw').value;
    try {
      const user = state.signUp ? await API.signUp(mail, pw) : await API.signIn(mail, pw);
      if (!user) {
        $('auth-error').style.color = 'var(--ink)';
        $('auth-error').textContent = 'Fast geschafft: Bestätige deine E-Mail-Adresse über den Link, den du erhalten hast, und melde dich dann an.';
        return;
      }
      showApp(user);
      try { await loadClasses(); } catch (e2) { showError(e2); }
    } catch (err) {
      $('auth-error').style.color = '';
      $('auth-error').textContent = /invalid login/i.test(err.message) ? 'E-Mail oder Passwort stimmt nicht.' : err.message;
    }
  });

  $('btn-logout').addEventListener('click', async () => { await API.signOut(); showApp(null); });

  // ---------------- Klassen ----------------
  async function loadClasses(selectId) {
    state.classes = await API.listClasses();
    const sel = $('sel-class');
    sel.innerHTML = state.classes.map(c => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
    const hasClass = state.classes.length > 0;
    $('no-class').classList.toggle('hidden', hasClass);
    $('class-area').classList.toggle('hidden', !hasClass);
    sel.disabled = !hasClass;
    if (!hasClass) return;
    let id = selectId || (state.cls && state.cls.id);
    try { id = id || localStorage.getItem('einmaleins-lp-class'); } catch (e) { /* ignorieren */ }
    if (!state.classes.some(c => c.id === id)) id = state.classes[0].id;
    sel.value = id;
    await selectClass(id);
  }

  async function selectClass(id) {
    state.cls = state.classes.find(c => c.id === id);
    state.cls.settings = Facts.withDefaults(state.cls.settings);
    try { localStorage.setItem('einmaleins-lp-class', id); } catch (e) { /* ignorieren */ }
    await loadClassData();
    renderAll();
  }

  async function loadClassData() {
    state.students = await API.listStudents(state.cls.id);
    const ids = state.students.map(s => s.id);
    [state.stats, state.sessions] = await Promise.all([API.classStats(ids), API.classSessions(ids)]);
    state.byStudent = {};
    for (const s of state.students) state.byStudent[s.id] = {};
    for (const f of state.stats) if (state.byStudent[f.student_id]) state.byStudent[f.student_id][f.fact] = f;
  }

  $('sel-class').addEventListener('change', e => selectClass(e.target.value).catch(showError));
  $('btn-new-class').addEventListener('click', async () => {
    const name = await ask('Neue Klasse', 'Name der Klasse, z. B. B1a', '');
    if (!name || !name.trim()) return;
    try {
      const c = await API.createClass(name.trim().slice(0, 60));
      await loadClasses(c.id);
      switchTab('students');
    } catch (e) { showError(e); }
  });

  // ---------------- Tabs ----------------
  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    ['overview', 'students', 'settings'].forEach(t => $('tab-' + t).classList.toggle('hidden', t !== tab));
  }
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  function renderAll() {
    renderOverview();
    renderStudents();
    renderSettings();
  }

  // ---------------- Auswertung ----------------
  function studentSummary(s) {
    const set = state.cls.settings;
    const mine = state.byStudent[s.id] || {};
    const facts = Facts.allFacts(set);
    const res = { green: 0, total: facts.length, red: [], kats: {} };
    for (const kat of Facts.aktiveKategorien(set)) res.kats[kat.id] = { g: 0, t: 0, b: {} };
    for (const k of facts) {
      const st = Facts.status(mine[k], set.ziel);
      const bid = Facts.bereichOf(k), x = res.kats[Facts.bereich(bid).kat];
      x.t++; x.b[bid] = x.b[bid] || { g: 0, t: 0 }; x.b[bid].t++;
      if (st === 'green') { res.green++; x.g++; x.b[bid].g++; }
      if (st === 'red') res.red.push(k);
    }
    const sess = state.sessions.filter(x => x.student_id === s.id);
    res.kanal = Kanal.compute(set, mine, sess, s.kanal || {});
    res.rounds = sess.length;
    res.week = sess.filter(x => Date.now() - new Date(x.started_at) < 7 * 864e5).length;
    return res;
  }

  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }

  function ago(iso) {
    if (!iso) return '<span class="muted">nie</span>';
    const d = Math.floor((Date.now() - new Date(iso)) / 864e5);
    if (d <= 0) return 'heute';
    if (d === 1) return 'gestern';
    return 'vor ' + d + ' Tagen';
  }

  function factClassInfo(k) {
    const set = state.cls.settings;
    let green = 0, seen = 0;
    const red = [];
    for (const s of state.students) {
      const st = Facts.status(state.byStudent[s.id][k], set.ziel);
      if (st !== 'none') seen++;
      if (st === 'green') green++;
      else if (st === 'red') red.push(s.nickname);
    }
    return { green, seen, red, n: state.students.length };
  }

  // Tooltip-Titel: bei Divisionen beide Richtungen
  function tipTitle(k) {
    if (!Facts.istEinmaleins(k) || Facts.parse(k).op === 'm') return esc(Facts.label(k));
    return esc(Facts.label(k, false)) + '<br>' + esc(Facts.label(k, true));
  }

  // Übersicht eines Bereichs: 1⋅1 als Tabelle, alles andere als Kacheln
  function bereichMap(container, set, id, cell) {
    const b = Facts.bereich(id);
    if (b.einmaleins) {
      Heatmap.render(container, Facts.gruppen(set, id).map(g => +g.id), b.einmaleins, k => {
        const { reihe, faktor } = Facts.parse(k);
        return Object.assign({ text: reihe * faktor }, cell(k));
      });
    } else {
      Heatmap.kacheln(container, Facts.gruppen(set, id), k => Object.assign({ text: Facts.kachelText(k) }, cell(k)));
    }
  }

  // Umschalter Kategorie und Bereich; ruft draw(bereichId) auf
  function bereichWahl(segKat, segB, set, cur, draw) {
    const kats = Facts.aktiveKategorien(set);
    if (!kats.length) { segKat.innerHTML = ''; segB.innerHTML = ''; return null; }
    let kat = kats.find(k => k.bereiche.some(b => b.id === cur)) || kats[0];
    let bid = kat.bereiche.some(b => b.id === cur) ? cur : kat.bereiche[0].id;
    const render = () => {
      segKat.innerHTML = kats.map(k => '<button data-kat="' + k.id + '" class="' + (k.id === kat.id ? 'active' : '') + '">' + esc(k.name) + '</button>').join('');
      segB.innerHTML = kat.bereiche.length > 1 ? kat.bereiche.map(b => '<button data-b="' + b.id + '" class="' + (b.id === bid ? 'active' : '') + '">' + esc(b.name) + '</button>').join('') : '';
      segKat.querySelectorAll('button').forEach(x => x.addEventListener('click', () => { kat = kats.find(k => k.id === x.dataset.kat); bid = kat.bereiche[0].id; render(); }));
      segB.querySelectorAll('button').forEach(x => x.addEventListener('click', () => { bid = x.dataset.b; render(); }));
      draw(bid);
    };
    render();
    return bid;
  }

  function renderOverview() {
    const set = state.cls.settings;
    const n = state.students.length;
    const kats = Facts.aktiveKategorien(set);
    const sums = state.students.map(studentSummary);
    const totalGreen = sums.reduce((a, s) => a + s.green, 0);
    const totalFacts = sums.reduce((a, s) => a + s.total, 0);
    const active7 = state.students.filter(s => s.last_active && Date.now() - new Date(s.last_active) < 7 * 864e5).length;
    const roundsWeek = sums.reduce((a, s) => a + s.week, 0);

    $('kpis').innerHTML =
      kpi(n, 'Schüler:innen') +
      kpi(active7 + ' / ' + n, 'aktiv in den letzten 7 Tagen') +
      kpi(pct(totalGreen, totalFacts) + ' %', 'aller Rechnungen automatisiert') +
      kpi(roundsWeek, 'Runden in den letzten 7 Tagen');

    // Übersicht pro Bereich
    const drawClass = id => {
      state.viewBereich = id;
      const b = Facts.bereich(id);
      $('heat-sub').textContent = b.name + ' (' + b.beispiel + '). Farbe = Anteil der Klasse, bei dem die Rechnung automatisiert ist. Fahre über ein Feld für Details.';
      bereichMap($('class-heatmap'), set, id, k => {
        const info = factClassInfo(k);
        if (!n || !info.seen) return { cls: 'none', tip: '<b>' + tipTitle(k) + '</b><br>noch von niemandem geübt' };
        let tip = '<b>' + tipTitle(k) + '</b><br>automatisiert: ' + info.green + ' von ' + n;
        if (info.red.length) tip += '<br>zuletzt falsch: ' + esc(info.red.slice(0, 8).join(', ')) + (info.red.length > 8 ? ' …' : '');
        return { style: 'background:' + Facts.shareColor(info.green / n), tip };
      });
    };
    if (!bereichWahl($('seg-stufe'), $('seg-bereich'), set, state.viewBereich, drawClass)) {
      $('class-heatmap').innerHTML = '<p class="muted">Kein Bereich freigeschaltet. Siehe Einstellungen.</p>';
    }

    // Schwierigste Rechnungen (nur unter denen, die schon geübt wurden)
    const all = Facts.allFacts(set).map(k => Object.assign({ k }, factClassInfo(k))).filter(x => x.seen > 0);
    all.sort((a, b) => (a.green / a.seen) - (b.green / b.seen) || b.red.length - a.red.length);
    const hard = all.slice(0, 10);
    $('hardest').innerHTML = hard.length
      ? '<table class="list"><tr><th>Rechnung</th><th>Bereich</th><th>automatisiert</th><th>zuletzt falsch</th></tr>' +
        hard.map(x => '<tr><td><b>' + esc(Facts.label(x.k)) + '</b></td><td class="small">' + esc(Facts.bereich(Facts.bereichOf(x.k)).name) + '</td><td>' + bar(x.green, x.seen) + x.green + ' von ' + x.seen + '</td><td class="small">' + esc(x.red.join(', ')) + '</td></tr>').join('') +
        '</table><p class="muted small">«von» zählt nur Schüler:innen, die die Rechnung schon geübt haben.</p>'
      : '<p class="muted">Noch keine Daten. Sobald die Klasse übt, siehst du hier, welche Rechnungen am meisten Mühe machen.</p>';

    // Tabelle
    let html = '<tr><th>Name</th><th>Kanal</th>' + kats.map(k => '<th title="' + esc(k.bereiche.map(b => b.name).join(', ')) + '">' + esc(k.name) + '</th>').join('') +
      '<th>Runden</th><th>zuletzt aktiv</th><th>zuletzt falsch</th></tr>';
    const rows = state.students.map((s, i) => ({ s, sum: sums[i] }));
    rows.sort((a, b) => a.sum.green - b.sum.green);
    for (const { s, sum } of rows) {
      html += '<tr class="click" data-id="' + s.id + '"><td style="white-space:nowrap"><span class="mini-av">' + Kanal.avatarHead(s.avatar || Kanal.DEFAULT_AVATAR) + '</span><b>' + esc(s.nickname) + '</b></td>' +
        '<td style="white-space:nowrap"><b>' + Kanal.fmtFollower(sum.kanal.followers) + '</b> <span class="muted small">' + esc(sum.kanal.titel) + '</span>' +
          '<br><span class="small">⭐ ' + sum.kanal.punkte + (sum.kanal.warnReihen.length ? ' <span style="color:var(--orange)">⚠️ ' + sum.kanal.warnReihen.length + ' wackelt</span>' : '') + '</span></td>' +
        kats.map(k => { const x = sum.kats[k.id]; const t = k.bereiche.map(b => b.name + ': ' + pct((x.b[b.id] || {}).g, (x.b[b.id] || {}).t) + ' %').join(', '); return '<td style="white-space:nowrap" title="' + esc(t) + '">' + bar(x.g, x.t) + pct(x.g, x.t) + ' %</td>'; }).join('') +
        '<td style="white-space:nowrap">' + sum.rounds + (sum.week ? ' <span class="muted small">(' + sum.week + ' diese Woche)</span>' : '') + '</td>' +
        '<td>' + ago(s.last_active) + '</td>' +
        '<td>' + sum.red.slice(0, 4).map(k => '<span class="chip">' + esc(Facts.shortText(k)) + '</span>').join('') + (sum.red.length > 4 ? ' <span class="muted small">+' + (sum.red.length - 4) + '</span>' : '') + '</td></tr>';
    }
    if (!n) html += '<tr><td colspan="' + (6 + kats.length) + '" class="muted">Noch keine Schüler:innen. Erfasse sie im Tab «Schüler:innen».</td></tr>';
    $('tbl-overview').innerHTML = html;
    $('tbl-overview').querySelectorAll('tr.click').forEach(tr => tr.addEventListener('click', () => openStudent(tr.dataset.id)));
  }

  function kpi(v, l) { return '<div class="kpi"><b>' + v + '</b><span>' + l + '</span></div>'; }
  function bar(a, b) { return '<span class="mini-bar" style="width:70px"><div style="width:' + pct(a, b) + '%"></div></span>'; }

  // Einzelansicht
  function openStudent(id) {
    const s = state.students.find(x => x.id === id);
    const set = state.cls.settings;
    const mine = state.byStudent[id] || {};
    const sum = studentSummary(s);
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal"><div class="row"><h2 class="grow" style="margin:0">' + esc(s.nickname) + '</h2>' +
      '<button class="ghost" id="m-close">Schliessen ✕</button></div>' +
      '<div class="row" style="margin:.5rem 0"><div class="seg" id="m-seg"></div><div class="seg" id="m-segb"></div></div>' +
      '<p class="muted">' + sum.green + ' von ' + sum.total + ' Rechnungen automatisiert, ' + sum.rounds + ' Runden, zuletzt aktiv: ' + ago(s.last_active) + '</p>' +
      '<div class="m-grid"><div><p class="small" id="m-title" style="font-weight:600"></p>' +
      '<div id="m-heat"></div>' +
      '<div class="legend"><span><i style="background:var(--green)"></i>sitzt</span><span><i style="background:var(--orange)"></i>richtig, aber noch nicht automatisiert</span><span><i style="background:var(--red)"></i>zuletzt falsch</span><span><i style="background:var(--none)"></i>noch nicht geübt</span></div></div>' +
      '<div><div id="m-phone"></div><p class="small muted" style="text-align:center;margin-top:.5rem">Live-Tage diese Woche: <b>' + sum.kanal.wocheTage + '</b>, Upgrade-Punkte: <b>' + sum.kanal.punkte + '</b> (' + Kanal.normKanal(s.kanal).kaeufe.length + ' Upgrades gekauft)' +
        (sum.kanal.warnReihen.length ? '<br><span style="color:var(--orange)">⚠️ Wackelt: ' + esc(sum.kanal.warnReihen.map(w => w.text).join(', ')) + '</span>' : '') + '</p></div></div></div>';
    document.body.appendChild(bg);
    const draw = id => {
      bg.querySelector('#m-title').textContent = Facts.bereich(id).name;
      bereichMap(bg.querySelector('#m-heat'), set, id, k => {
        const f = mine[k];
        const stt = Facts.status(f, set.ziel);
        let tip = '<b>' + tipTitle(k) + '</b><br>' + Facts.STATUS_TEXT[stt];
        if (f && f.attempts) tip += '<br>' + f.correct + ' von ' + f.attempts + ' richtig, ' + f.fast + '-mal schnell<br>zuletzt ' + String((f.last_ms / 1000).toFixed(1)).replace('.', ',') + ' Sek.';
        return { cls: stt, tip };
      });
    };
    bereichWahl(bg.querySelector('#m-seg'), bg.querySelector('#m-segb'), set, state.viewBereich, draw);
    Kanal.phone(bg.querySelector('#m-phone'), {
      nickname: s.nickname, followers: sum.kanal.followers, viewers: sum.kanal.viewers, live: sum.kanal.live,
      owned: sum.kanal.owned, warn: sum.kanal.warn, led: (s.kanal || {}).led, avatar: s.avatar || Kanal.DEFAULT_AVATAR,
      banner: sum.kanal.warnUpgrade ? '⚠️ «' + sum.kanal.warnUpgrade.name + '» ist in Gefahr' : null,
      chat: Kanal.startChat(sum.kanal)
    });
    const close = () => { bg.remove(); document.querySelectorAll('.tooltip').forEach(t => t.classList.add('hidden')); };
    bg.querySelector('#m-close').addEventListener('click', close);
    bg.addEventListener('click', e => { if (e.target === bg) close(); });
  }

  // ---------------- Stream-Wand (alle Kanäle, zum Projizieren) ----------------
  function openWand() {
    if (!state.cls) return;
    const W = { timer: null, chatTimer: null, prev: {}, hide: false, tiles: {} };
    const wrap = document.createElement('div');
    wrap.className = 'wand';
    wrap.innerHTML =
      '<div class="wand-top">' +
        '<div class="wand-title"><span class="logo">1⋅1</span><b>' + esc(state.cls.name) + ' ist live</b><span class="wand-live" id="w-live"></span></div>' +
        '<div class="wand-ctrl">' +
          '<button id="w-music" class="secondary">🎵 Musik</button>' +
          '<input type="range" id="w-vol" min="0" max="1" step="0.05" value="0.5" title="Lautstärke">' +
          '<label class="btn secondary wand-file">🎧 Eigene Musik<input type="file" id="w-file" accept="audio/*" hidden></label>' +
          '<label class="wand-check"><input type="checkbox" id="w-fol" checked> Follower zeigen</label>' +
          '<button id="w-full" class="secondary">⛶ Vollbild</button>' +
          '<button id="w-close" class="ghost">✕ Schliessen</button>' +
        '</div>' +
      '</div>' +
      '<div class="wand-grid" id="w-grid"></div>' +
      '<div class="wand-toasts" id="w-toasts"></div>';
    document.body.appendChild(wrap);
    document.body.classList.add('wand-open');
    const $w = id => wrap.querySelector('#' + id);

    const set = () => state.cls.settings;
    const kanalOf = st => {
      const mine = state.byStudent[st.id] || {};
      const sess = state.sessions.filter(x => x.student_id === st.id);
      return Kanal.compute(set(), mine, sess, st.kanal || {});
    };
    const istLive = st => st.last_active && (Date.now() - new Date(st.last_active)) < 5 * 60 * 1000;

    // Grösse so wählen, dass alle Handys auf den Bildschirm passen
    function fit() {
      const n = Math.max(1, state.students.length);
      const top = $w('w-grid').getBoundingClientRect().top;
      const Wd = window.innerWidth - 32, Hd = window.innerHeight - top - 16, gap = 14, ratio = 300 / 617;
      // kleinste Spaltenzahl mit (fast) maximaler Grösse: ergibt ausgeglichene Reihen (z. B. 4 + 4 statt 7 + 1)
      let best = 60, cols = n;
      for (let c = 1; c <= n; c++) {
        const r = Math.ceil(n / c);
        const w = Math.min((Wd - gap * (c - 1)) / c, ((Hd - gap * (r - 1)) / r) * ratio);
        if (w > best * 1.02) { best = w; cols = c; }
      }
      wrap.style.setProperty('--cols', cols);
      wrap.style.setProperty('--tw', Math.floor(best) + 'px');
      wrap.style.setProperty('--ts', (best / 300).toFixed(4));
    }

    function tileHtml(st) {
      return '<div class="wand-tile" data-id="' + st.id + '"><div class="wand-phone"></div></div>';
    }

    function renderTile(st, c) {
      const el = wrap.querySelector('.wand-tile[data-id="' + st.id + '"] .wand-phone');
      if (!el) return;
      const chat = (W.tiles[st.id] && W.tiles[st.id].chat) || Kanal.startChat(c).slice(-2);
      W.tiles[st.id] = { chat };
      Kanal.phone(el, {
        nickname: st.nickname, followers: c.followers, viewers: c.viewers, live: istLive(st) || c.live,
        owned: c.owned, warn: c.warn, led: (st.kanal || {}).led, avatar: st.avatar || Kanal.DEFAULT_AVATAR,
        chat, hideFollowers: W.hide
      });
      el.parentElement.classList.toggle('jetzt-live', istLive(st));
      el.parentElement.classList.toggle('rahmen', c.owned.has('rahmen'));
      el.parentElement.style.setProperty('--rc', (st.kanal || {}).led || '#8b6cff');
    }

    function toast(text) {
      const t = document.createElement('div');
      t.className = 'wand-toast';
      t.textContent = text;
      $w('w-toasts').appendChild(t);
      setTimeout(() => t.remove(), 6000);
      while ($w('w-toasts').children.length > 4) $w('w-toasts').removeChild($w('w-toasts').firstChild);
    }

    function signatur(st, c) {
      const k = Kanal.normKanal(st.kanal);
      const gruen = Facts.allFacts(set()).filter(f => Facts.status((state.byStudent[st.id] || {})[f], set().ziel) === 'green').length;
      return { kaeufe: k.kaeufe.length, last: k.kaeufe.length ? k.kaeufe[k.kaeufe.length - 1].u : null, titel: c.titel, gruen,
        look: JSON.stringify([st.avatar, k.auswahl, k.led, [...c.owned], [...c.warn], istLive(st), W.hide]) };
    }

    function renderAll(first) {
      const studs = state.students.slice().sort((a, b) => a.nickname.localeCompare(b.nickname));
      if (first || wrap.querySelectorAll('.wand-tile').length !== studs.length) {
        $w('w-grid').innerHTML = studs.map(tileHtml).join('');
        fit();
      }
      let live = 0;
      for (const st of studs) {
        const c = kanalOf(st);
        const sig = signatur(st, c);
        const p = W.prev[st.id];
        if (istLive(st)) live++;
        if (p && !first) {
          const name = Kanal.kanalName(st.nickname);
          const jubel = [];
          if (sig.kaeufe > p.kaeufe && sig.last) {
            const u = Kanal.UPG[sig.last];
            const lv = Kanal.besitz(Kanal.normKanal(st.kanal), sig.last);
            const was = u && u.stufen[lv - 1] ? u.stufen[lv - 1].name : 'ein Upgrade';
            toast('🛒 @' + name + ' hat «' + was + '» geholt!');
            jubel.push('neues Upgrade: ' + was + ' 🔥');
          }
          if (sig.titel !== p.titel && c.followers > 0) { toast('🎉 @' + name + ' ist jetzt ' + sig.titel + '!'); jubel.push('omg ' + sig.titel + '!! 🎉'); }
          if (sig.gruen > p.gruen) { toast('🔥 @' + name + ': +' + (sig.gruen - p.gruen) + ' grüne Rechnungen'); jubel.push('+' + (sig.gruen - p.gruen) + ' grün! W 👑'); }
          if (jubel.length) {
            W.tiles[st.id] = W.tiles[st.id] || {};
            W.tiles[st.id].chat = ((W.tiles[st.id].chat) || []).concat(jubel.map(t => ({ user: 'klasse_' + state.cls.name.toLowerCase().replace(/[^a-z0-9]/g, ''), color: '#fcd34d', text: t }))).slice(-3);
          }
        }
        if (!p || p.look !== sig.look || p.kaeufe !== sig.kaeufe || p.titel !== sig.titel || p.gruen !== sig.gruen) renderTile(st, c);
        W.prev[st.id] = sig;
      }
      $w('w-live').textContent = live ? '🔴 ' + live + ' gerade live' : '';
    }

    async function refresh() {
      try { await loadClassData(); renderAll(false); } catch (e) { /* nächster Versuch */ }
    }

    renderAll(true);
    W.timer = setInterval(refresh, 20000);
    // ab und zu eine aufmunternde Nachricht in einem zufälligen Handy
    W.chatTimer = setInterval(() => {
      const tiles = wrap.querySelectorAll('.wand-tile');
      if (!tiles.length) return;
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      const m = Kanal.randomPositiv();
      const id = t.dataset.id;
      if (W.tiles[id]) W.tiles[id].chat = (W.tiles[id].chat || []).concat(m).slice(-3);
      Kanal.pushChat(t.querySelector('.wand-phone'), m);
    }, 2500);
    const onResize = () => fit();
    window.addEventListener('resize', onResize);

    // Steuerung
    $w('w-music').addEventListener('click', () => {
      if (Musik.laeuft) { Musik.stop(); $w('w-music').textContent = '🎵 Musik'; }
      else { Musik.start(null); Musik.lautstaerke(+$w('w-vol').value); $w('w-music').textContent = '⏸ Musik stoppen'; }
    });
    $w('w-vol').addEventListener('input', e => Musik.lautstaerke(+e.target.value));
    $w('w-file').addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      Musik.start(f); Musik.lautstaerke(+$w('w-vol').value);
      $w('w-music').textContent = '⏸ Musik stoppen';
    });
    $w('w-fol').addEventListener('change', e => { W.hide = !e.target.checked; renderAll(false); });
    $w('w-full').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {});
      setTimeout(fit, 300);
    });
    $w('w-close').addEventListener('click', () => {
      clearInterval(W.timer); clearInterval(W.chatTimer);
      window.removeEventListener('resize', onResize);
      Musik.stop();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      document.body.classList.remove('wand-open');
      wrap.remove();
    });
  }
  $('btn-wand').addEventListener('click', openWand);

  // ---------------- Schüler:innen ----------------
  function renderStudents() {
    let html = '<tr><th>Name</th><th>Code</th><th>zuletzt aktiv</th><th></th></tr>';
    for (const s of state.students) {
      html += '<tr><td><b>' + esc(s.nickname) + '</b></td><td class="code">' + esc(s.code) + '</td><td>' + ago(s.last_active) + '</td>' +
        '<td style="text-align:right;white-space:nowrap">' +
        '<button class="ghost" data-act="rename" data-id="' + s.id + '">Umbenennen</button>' +
        '<button class="ghost" data-act="reset" data-id="' + s.id + '">Zurücksetzen</button>' +
        '<button class="ghost" data-act="delete" data-id="' + s.id + '" style="color:#b42318">Löschen</button></td></tr>';
    }
    if (!state.students.length) html += '<tr><td colspan="4" class="muted">Noch keine Schüler:innen erfasst.</td></tr>';
    $('tbl-students').innerHTML = html;
    $('tbl-students').querySelectorAll('button[data-act]').forEach(b => b.addEventListener('click', () => studentAction(b.dataset.act, b.dataset.id)));
  }

  async function studentAction(act, id) {
    const s = state.students.find(x => x.id === id);
    try {
      if (act === 'rename') {
        const n = await ask('Umbenennen', 'Neuer Name für ' + s.nickname, s.nickname);
        if (!n || !n.trim()) return;
        await API.renameStudent(id, n.trim().slice(0, 40));
      } else if (act === 'reset') {
        if (!await sure('Zurücksetzen?', 'Alle Ergebnisse von ' + s.nickname + ' werden gelöscht. Der Code bleibt gleich.', 'Zurücksetzen')) return;
        await API.resetStudent(id);
      } else if (act === 'delete') {
        if (!await sure('Löschen?', s.nickname + ' wird mit allen Ergebnissen endgültig gelöscht.')) return;
        await API.deleteStudent(id);
      }
      await loadClassData();
      renderAll();
    } catch (e) { showError(e); }
  }

  $('btn-add-students').addEventListener('click', async () => {
    const names = $('inp-names').value.split('\n').map(x => x.trim()).filter(Boolean).map(x => x.slice(0, 40));
    if (!names.length) return;
    const btn = $('btn-add-students');
    btn.disabled = true;
    try {
      await API.addStudents(state.cls.id, names);
      $('inp-names').value = '';
      await loadClassData();
      renderAll();
    } catch (e) {
      showError(e);
    } finally {
      btn.disabled = false;
    }
  });

  $('btn-print').addEventListener('click', () => {
    const url = studentUrl();
    $('print-area').innerHTML = state.students.map(s =>
      '<div class="print-card"><h4>' + esc((window.APP_CONFIG && window.APP_CONFIG.APP_NAME) || '1⋅1-Trainer') + '</h4>' +
      '<p>Name: <b>' + esc(s.nickname) + '</b> (Klasse ' + esc(state.cls.name) + ')</p>' +
      '<span class="code">' + esc(s.code) + '</span>' +
      '<p>' + esc(url) + '</p></div>').join('');
    window.print();
  });

  function studentUrl() { return new URL('index.html', location.href).href.replace(/index\.html$/, ''); }

  // ---------------- Einstellungen ----------------
  // Beispiele zum aktuellen Zeitlimit anzeigen
  function zeitPreview() {
    const num = id => { const v = parseFloat($(id).value); return isNaN(v) ? 0 : v; };
    const s = { lesezeit: num('set-lese'), tippzeit: num('set-tipp'), zuschlag_gross: num('set-zuschlag'), zuschlag_division: num('set-zdiv'), leichte_reihen: draftLeicht, abzug_leicht: num('set-abzug'), abzug_einer: num('set-einer') };
    const f = x => String(Math.round(x * 10) / 10).replace('.', ',') + ' Sek.';
    const ex = (k, flip) => Facts.label(k, flip) + ' → <b>' + f(Facts.zeitlimit(k, s, flip)) + '</b>';
    $('zeit-preview').innerHTML = 'Beispiele: Kleines 1⋅1: ' + ex('m-1-7') + ', ' + ex('m-1-10') + ', ' + ex('m-2-4') + ', ' + ex('m-5-3') + ', ' + ex('m-3-3') + ', ' + ex('m-7-8') +
      '<br>Kleines 1⋅1 dividieren: ' + ex('d-7-1') + ', ' + ex('d-7-1', true) + ', ' + ex('d-7-8') + ', ' + ex('d-7-10') +
      '<br>Grosses 1⋅1: ' + ex('m-17-1') + ', ' + ex('m-12-4') + ', ' + ex('m-17-8') +
      '<br>Grosses 1⋅1 dividieren: ' + ex('d-17-8') + ', ' + ex('d-17-8', true);
    drawBereichZeiten();
  }

  // ---------------- Bereiche freischalten ----------------
  let draftBereiche = [], draftZusatz = {};
  function draftSettings() {
    const num = id => { const v = parseFloat($(id).value); return isNaN(v) ? 0 : v; };
    return Facts.withDefaults(Object.assign({}, state.cls.settings, {
      lesezeit: num('set-lese'), tippzeit: num('set-tipp'), zuschlag_gross: num('set-zuschlag'),
      bereiche: Facts.BEREICHE.map(b => b.id), zusatz: draftZusatz
    }));
  }
  function zeitSpanne(id) {
    const s = draftSettings();
    const z = Facts.bereichFacts(s, id).flatMap(k => Facts.istTyp(k) ? [1, 2, 3, 4, 5, 6, 7, 8].map(() => Facts.zeitlimit(k, s)) : [Facts.zeitlimit(k, s)]);
    const f = x => String(Math.round(x * 10) / 10).replace('.', ',');
    if (!z.length) return '';
    const mn = Math.min(...z), mx = Math.max(...z);
    return mn === mx ? f(mn) + ' Sek.' : f(mn) + ' bis ' + f(mx) + ' Sek.';
  }
  function drawBereichZeiten() {
    document.querySelectorAll('#bereich-liste [data-spanne]').forEach(el => { el.textContent = '→ ' + zeitSpanne(el.dataset.spanne); });
  }
  function drawBereiche() {
    let html = '';
    for (const kat of Facts.KATEGORIEN) {
      const list = Facts.BEREICHE.filter(b => b.kat === kat.id);
      if (!list.length) continue;
      html += '<div><div class="b-kat-name">' + esc(kat.name) + '</div>';
      for (const b of list) {
        const on = draftBereiche.includes(b.id);
        html += '<div class="b-row' + (on ? ' on' : '') + '"><button type="button" class="switch' + (on ? ' on' : '') + '" data-b="' + b.id + '" aria-label="' + esc(b.name) + ' ein- oder ausblenden"></button>' +
          '<div class="grow"><span class="b-name">' + esc(b.name) + '</span> <span class="b-bsp">' + esc(b.beispiel) + '</span></div>' +
          (b.einmaleins ? '<span class="b-zeit">Zeit: siehe Zeitlimit unten</span>'
            : '<span class="b-zeit">Denkzeit + <input type="number" min="0" max="30" step="0.5" data-z="' + b.id + '" value="' + (draftZusatz[b.id] != null ? draftZusatz[b.id] : Facts.DEFAULT_ZUSATZ[b.id]) + '"> Sek. <span data-spanne="' + b.id + '"></span></span>') +
          '</div>';
      }
      html += '</div>';
    }
    $('bereich-liste').innerHTML = html;
    $('bereich-liste').querySelectorAll('.switch').forEach(x => x.addEventListener('click', () => {
      const id = x.dataset.b;
      draftBereiche = draftBereiche.includes(id) ? draftBereiche.filter(y => y !== id) : draftBereiche.concat(id);
      drawBereiche();
    }));
    $('bereich-liste').querySelectorAll('[data-z]').forEach(x => x.addEventListener('input', () => {
      const v = parseFloat(x.value);
      draftZusatz[x.dataset.z] = isNaN(v) ? 0 : Math.min(30, Math.max(0, v));
      drawBereichZeiten();
    }));
    drawBereichZeiten();
  }
  let draftLeicht = [];
  function drawLeicht() {
    let html = '';
    for (let r = 1; r <= 10; r++) html += '<label class="' + (draftLeicht.includes(r) ? 'on' : '') + '" data-r="' + r + '">' + r + 'er</label>';
    $('leicht-grid').innerHTML = html;
    $('leicht-grid').querySelectorAll('label').forEach(l => l.addEventListener('click', () => {
      const r = +l.dataset.r;
      draftLeicht = draftLeicht.includes(r) ? draftLeicht.filter(x => x !== r) : draftLeicht.concat(r).sort((a, b) => a - b);
      drawLeicht();
      zeitPreview();
    }));
  }
  ['set-lese', 'set-tipp', 'set-zuschlag', 'set-zdiv', 'set-abzug', 'set-einer'].forEach(id => $(id).addEventListener('input', zeitPreview));


  let draftReihen = [];
  function renderSettings() {
    const set = state.cls.settings;
    $('set-name').value = state.cls.name;
    draftReihen = set.reihen.slice();
    drawReihen();
    draftBereiche = set.bereiche.slice();
    draftZusatz = Object.assign({}, set.zusatz);
    $('set-zdiv').value = set.zuschlag_division;
    $('set-abzug').value = set.abzug_leicht;
    $('set-einer').value = set.abzug_einer;
    draftLeicht = set.leichte_reihen.slice();
    drawLeicht();
    $('set-lese').value = set.lesezeit;
    $('set-tipp').value = set.tippzeit;
    $('set-zuschlag').value = set.zuschlag_gross;
    drawBereiche();
    zeitPreview();
    $('set-ziel').value = set.ziel;
    $('set-ziel2').value = set.ziel_streng;
    $('set-n').value = set.aufgaben_pro_runde;
    $('set-msg').textContent = '';
  }

  function drawReihen() {
    let html = '';
    for (let r = 1; r <= 20; r++) html += '<label class="' + (draftReihen.includes(r) ? 'on' : '') + '" data-r="' + r + '">' + r + 'er</label>';
    $('reihen-grid').innerHTML = html;
    $('reihen-grid').querySelectorAll('label').forEach(l => l.addEventListener('click', () => {
      const r = +l.dataset.r;
      draftReihen = draftReihen.includes(r) ? draftReihen.filter(x => x !== r) : draftReihen.concat(r).sort((a, b) => a - b);
      drawReihen();
    }));
  }

  document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.preset;
    const range = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
    if (p === 'klein') draftReihen = [...new Set(draftReihen.filter(r => r > 10).concat(range(1, 10)))];
    if (p === 'gross') draftReihen = [...new Set(draftReihen.filter(r => r <= 10).concat(range(11, 20)))];
    if (p === 'alle') draftReihen = range(1, 20);
    if (p === 'keine') draftReihen = [];
    draftReihen.sort((a, b) => a - b);
    drawReihen();
  }));

  $('btn-save-settings').addEventListener('click', async () => {
    const msg = $('set-msg');
    if (!draftBereiche.length) { msg.style.color = '#b42318'; msg.textContent = 'Schalte mindestens einen Bereich frei.'; return; }
    if (!draftReihen.length && draftBereiche.some(id => Facts.bereich(id).einmaleins)) { msg.style.color = '#b42318'; msg.textContent = 'Wähle mindestens eine Reihe fürs 1⋅1.'; return; }
    const clamp = (v, a, z, d) => { v = parseFloat(v); return isNaN(v) ? d : Math.min(z, Math.max(a, v)); };
    const zusatz = {};
    Facts.BEREICHE.filter(b => !b.einmaleins).forEach(b => { zusatz[b.id] = clamp(draftZusatz[b.id], 0, 30, Facts.DEFAULT_ZUSATZ[b.id]); });
    const settings = {
      bereiche: Facts.BEREICHE.map(b => b.id).filter(id => draftBereiche.includes(id)),
      zusatz,
      reihen: draftReihen,
      zuschlag_division: clamp($('set-zdiv').value, 0, 30, 0),
      leichte_reihen: draftLeicht,
      abzug_leicht: clamp($('set-abzug').value, 0, 10, 0.5),
      abzug_einer: clamp($('set-einer').value, 0, 10, 1),
      lesezeit: clamp($('set-lese').value, 0, 20, 1),
      tippzeit: clamp($('set-tipp').value, 0.5, 10, 1),
      zuschlag_gross: clamp($('set-zuschlag').value, 0, 30, 2),
      ziel: Math.round(clamp($('set-ziel').value, 1, 10, 3)),
      ziel_streng: Math.round(clamp($('set-ziel2').value, 1, 10, 5)),
      aufgaben_pro_runde: Math.round(clamp($('set-n').value, 5, 60, 20))
    };
    const name = $('set-name').value.trim().slice(0, 60) || state.cls.name;
    try {
      await API.updateClass(state.cls.id, { name, settings });
      msg.style.color = '#067647';
      msg.textContent = 'Gespeichert ✓';
      await loadClasses(state.cls.id);
      switchTab('settings');
      $('set-msg').style.color = '#067647';
      $('set-msg').textContent = 'Gespeichert ✓';
    } catch (e) {
      msg.style.color = '#b42318';
      msg.textContent = 'Fehler: ' + e.message;
    }
  });

  $('btn-delete-class').addEventListener('click', async () => {
    const name = await ask('Klasse löschen', 'Zum endgültigen Löschen den Namen der Klasse eintippen: ' + state.cls.name, '');
    if (name === null) return;
    if (name.trim() !== state.cls.name) { showError(new Error('Der Name stimmt nicht. Die Klasse wurde nicht gelöscht.')); return; }
    try {
      await API.deleteClass(state.cls.id);
      state.cls = null;
      await loadClasses();
      switchTab('overview');
    } catch (e) { showError(e); }
  });

  // ---------------- Start ----------------
  (async function init() {
    const cfg = window.APP_CONFIG || {};
    if (cfg.APP_NAME) { $('app-name').textContent = cfg.APP_NAME; }
    $('student-link').href = studentUrl();
    if (API.DEMO) {
      $('demo-badge').classList.remove('hidden');
      $('demo-login-hint').innerHTML = '<b>Demo-Modus:</b> Gib irgendeine E-Mail und ein Passwort (mind. 6 Zeichen) ein. Alles wird nur in diesem Browser gespeichert.';
    }
    try {
      const user = await API.getUser();
      showApp(user);
      if (user) { try { await loadClasses(); } catch (e2) { showError(e2); } }
    } catch (e) {
      showApp(null);
      $('auth-error').textContent = 'Verbindung fehlgeschlagen: ' + e.message;
    }
  })();
})();
