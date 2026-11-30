// Trainer für Schüler:innen
(function () {
  const $ = id => document.getElementById(id);
  const esc = Facts.escapeHtml;
  const CODE_KEY = 'einmaleins-code';
  const WAHL_KEY = 'einmaleins-wahl';
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  const state = {
    code: null, me: null, settings: null, stats: {}, sessions: [], kanal: {}, avatar: null,
    wahl: null, viewBereich: null, round: null, chat: null, chatTimer: null
  };

  function fmt(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }

  // ---------------- Ansichten ----------------
  function show(view) {
    ['login', 'home', 'play', 'result'].forEach(v => $('view-' + v).classList.toggle('hidden', v !== view));
    $('btn-logout').classList.toggle('hidden', view === 'login' || view === 'play');
    document.body.classList.toggle('playing', view === 'play');
    if (view !== 'home') stopChatLoop();
    if (view !== 'play') document.body.dataset.hg = '';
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
      state.wahl = null;
      renderHome();
      show('home');
      if (!state.avatar) openAvatarEditor(true);
      return true;
    } catch (e) {
      $('login-error').textContent = 'Verbindung fehlgeschlagen: ' + e.message;
      return false;
    }
  }

  // Freigeschaltete Bereiche können sich ändern: Einstellungen neu laden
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

    const liste = Facts.wahlListe(s);
    // Standard: zuletzt gewählter Bereich, sonst der erste
    if (!state.wahl) { try { state.wahl = localStorage.getItem(WAHL_KEY) || null; } catch (e) { /* ignorieren */ } }
    if (!liste.some(w => w.id === state.wahl)) state.wahl = liste.length ? liste[0].id : null;
    const teile = state.wahl ? Facts.teile(state.wahl) : [];
    if (!teile.includes(state.viewBereich)) state.viewBereich = teile[0] || null;

    let html = '';
    for (const kat of Facts.KATEGORIEN) {
      const items = liste.filter(w => w.kat === kat.id);
      if (!items.length) continue;
      html += '<div class="kat" data-kat="' + kat.id + '"><div class="kat-name">' + esc(kat.name) + '</div><div class="stufen">';
      for (const w of items) {
        const facts = Facts.gruppen(s, w.id).flatMap(g => g.facts);
        const c = counts(facts);
        html += '<button class="stufe' + (w.id === state.wahl ? ' active' : '') + '" data-wahl="' + w.id + '" data-kat="' + w.kat + '">' +
          '<span class="st-name">' + esc(w.name) + '</span>' +
          '<span class="st-bsp">' + esc(w.beispiel) + '</span>' +
          '<span class="progressbar">' + progressHtml(c, facts.length) + '</span>' +
          '<span class="st-info">' + c.green + ' von ' + facts.length + ' sitzen</span></button>';
      }
      html += '</div></div>';
    }
    $('stufen').innerHTML = html || '<p class="muted">Deine Lehrperson hat im Moment nichts zum Üben freigeschaltet.</p>';
    $('stufen').querySelectorAll('button.stufe').forEach(b => b.addEventListener('click', () => {
      state.wahl = b.dataset.wahl;
      try { localStorage.setItem(WAHL_KEY, state.wahl); } catch (e) { /* ignorieren */ }
      state.viewBereich = null;
      renderHome();
    }));

    // Offline: Auswahl einer Gruppe (beim 1⋅1 eine Reihe). Online ist immer alles gemischt.
    const sel = $('sel-reihe');
    const old = sel.value;
    let opts = '<option value="alle">Alles, die schwierigen zuerst</option>';
    if (state.wahl) for (const g of Facts.gruppen(s, state.wahl)) opts += '<option value="' + esc(g.id) + '">Nur ' + esc(g.name) + '</option>';
    sel.innerHTML = opts;
    if ([...sel.options].some(o => o.value === old)) sel.value = old;
    $('btn-start').disabled = !state.wahl;
    $('btn-offline').disabled = !state.wahl;
    const w = state.wahl ? Facts.wahl(state.wahl) : null;
    if (w) {
      const schwer = poolFor('alle').filter(k => ['red', 'orange'].includes(Facts.status(state.stats[k], s.ziel))).length;
      $('offline-hint').textContent = schwer
        ? 'Offline übst du in Ruhe deine ' + schwer + ' schwierigen Rechnungen. Das zählt nicht für grün, es geht aber auch nichts verloren.'
        : 'Offline übst du in Ruhe, ohne Zeit. Das zählt nicht für grün, es geht aber auch nichts verloren.';
    } else $('offline-hint').textContent = '';
    $('btn-start').querySelector('.m-sub').textContent = w ? 'alles gemischt, mit Zeit' : 'live, mit Zeit, zählt für grün';

    // Erklärung (nur aufgeklappt sichtbar)
    const lim = digits => fmt(s.lesezeit + digits * s.tippzeit);
    const leicht = s.leichte_reihen.map(r => r + 'er').join(', ').replace(/, ([^,]*)$/, ' und $1');
    let zeitText;
    const erster = teile.length ? Facts.bereich(teile[0]) : null;
    if (!erster || erster.einmaleins) {
      zeitText = 'Einstellige Resultate in ' + lim(1) + ' Sek., zweistellige in ' + lim(2) + ' Sek.' +
        (s.zuschlag_gross ? ' Beim grossen 1⋅1 hast du ' + fmt(s.zuschlag_gross) + ' Sek. mehr.' : '') +
        (s.zuschlag_division ? ' Beim Dividieren ' + fmt(s.zuschlag_division) + ' Sek. mehr.' : '') +
        (s.leichte_reihen.length && s.abzug_leicht ? ' Bei den ' + leicht + ' hast du ' + fmt(s.abzug_leicht) + ' Sek. weniger.' : '') +
        (s.abzug_einer ? ' Mit einer 1 in der Rechnung (1 ⋅ 7, 7 : 7) hast du ' + fmt(Math.max(1, s.lesezeit + s.tippzeit - s.abzug_einer)) + ' Sek.' : '');
    } else {
      const zeiten = poolFor('alle').map(k => Facts.zeitlimit(k, s));
      const mn = Math.min(...zeiten), mx = Math.max(...zeiten);
      zeitText = 'Bei «' + w.name + '» hast du je nach Rechnung ' + (mn === mx ? fmt(mn) : fmt(mn) + ' bis ' + fmt(mx)) + ' Sek. Längere Resultate bekommen mehr Zeit.' +
        (Facts.tasten(erster.id) === 'extra' ? ' Hier schickst du deine Antwort mit OK ab.' : '');
    }
    $('explain-body').innerHTML =
      '<p>Jedes Feld ist eine Rechnung. Die Farbe zeigt, wie gut du sie schon auswendig kannst:</p><ul>' +
      '<li><b>Grün:</b> Sitzt! Du hast sie ' + s.ziel + '-mal hintereinander richtig und schnell gelöst.' +
        (poolFor('alle').some(k => Facts.zielFor(k, s) > s.ziel) ? ' Bei Ja/Nein-Fragen und bei Aufgaben, die jedes Mal neue Zahlen haben, braucht es ' + s.ziel_streng + '-mal.' : '') + '</li>' +
      '<li><b>Orange:</b> Richtig, aber noch zu langsam oder noch nicht oft genug.</li>' +
      '<li><b>Rot:</b> Beim letzten Mal falsch. Diese Rechnungen kommen öfter dran.</li>' +
      '<li><b>Grau:</b> Noch nicht geübt.</li></ul>' +
      '<p><b>Wie schnell ist schnell?</b> ' + zeitText + '</p>' +
      '<p><b>Online</b> kommen alle Rechnungen gemischt. So merkst du, ob sie wirklich sitzen. <b>Offline</b> kannst du auch eine einzelne Reihe üben. Nicht zählen, auswendig wissen! 💪</p>';

    // Umschalter für die Übersicht (nur bei Mischungen)
    $('seg-stufe').innerHTML = teile.length > 1 ? teile.map(id => '<button data-b="' + id + '" class="' + (id === state.viewBereich ? 'active' : '') + '">' + esc(Facts.bereich(id).name) + '</button>').join('') : '';
    $('seg-stufe').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      state.viewBereich = b.dataset.b;
      $('seg-stufe').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      renderHeatmap();
    }));
    renderHeatmap();
    renderKanal();
  }

  // ---------------- Dein Kanal ----------------
  // Berechnet den Kanal und übernimmt neue Punkte, Boni und Verluste sofort ins Profil
  function kanalState() {
    const c = Kanal.compute(state.settings, state.stats, state.sessions, state.kanal);
    if (c.geaendert) {
      state.kanal = c.kanal;
      saveProfile(null, c.kanal);
      if (c.events.length) state.pendingEvents = (state.pendingEvents || []).concat(c.events);
    }
    return c;
  }

  function renderKanal() {
    const c = kanalState();
    state.owned = c.owned;
    if (!state.chat) state.chat = Kanal.startChat(c);
    // Ereignisse ausserhalb einer Runde (z. B. Wochenbonus beim Anmelden) im Chat zeigen
    if (state.pendingEvents && state.pendingEvents.length && !state.round) {
      state.chat = state.chat.concat(Kanal.eventChat(state.pendingEvents, c)).slice(-5);
      state.pendingEvents = [];
    }
    Kanal.phone($('kanal-phone'), {
      nickname: state.me.nickname, followers: c.followers, viewers: c.viewers, live: c.live,
      owned: c.owned, warn: c.warn, led: state.kanal.led, avatar: state.avatar, chat: state.chat,
      banner: c.warnUpgrade ? '⚠️ «' + c.warnUpgrade.name + '» ist in Gefahr' : null
    });
    $('btn-setup').innerHTML = '🛒 Upgrades <span class="pt-badge">⭐ ' + c.punkte + '</span>';
    const ziel = 3;
    $('kanal-week').innerHTML = (c.wocheTage >= ziel ? '🔥 Wochenziel geschafft: ' : '🔴 Live-Tage diese Woche: ') +
      '<b>' + c.wocheTage + ' von ' + ziel + '</b>' + (c.wocheTage < ziel ? ' <span class="muted">(+1 ⭐ bei 3)</span>' : '');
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
      '<div class="av-row"><b>Frisur</b><div class="chips" data-k="frisur">' + A.frisur.concat(Kanal.freieFrisuren(state.kanal)).map(f => '<button data-v="' + f + '">' + Kanal.AVATAR_NAMEN[f] + '</button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Haarfarbe</b><div class="swatches" data-k="haar">' + A.haar.concat(Kanal.freieHaarfarben(state.kanal)).map(c => '<button class="swatch" data-v="' + c + '" style="background:' + c + '"></button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Hoodie und Akzentfarbe</b><div class="swatches" data-k="farbe">' + A.farbe.map(c => '<button class="swatch" data-v="' + c + '" style="background:' + c + '"></button>').join('') + '</div></div>' +
      '<div class="av-row"><b>Brille</b><div class="chips" data-k="brille"><button data-v="false">ohne</button><button data-v="true">mit</button></div></div>' +
      '</div></div>' +
      '<div class="row end" style="margin-top:1rem">' + (first ? '' : '<button class="ghost" id="av-cancel">Abbrechen</button>') + '<button class="cta" id="av-save">Speichern</button></div>',
      (bg, close) => {
        const draw = () => {
          bg.querySelector('#av-prev').innerHTML = Kanal.avatarPreview(av, state.owned);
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

  // ---------------- Upgrade-Shop ----------------
  function openSetup() {
    let tab = 'setup';
    const name = Kanal.kanalName(state.me.nickname);
    modal('<div id="shop"></div>', (bg, close) => {
      const draw = () => {
        const c = kanalState();
        const k = Kanal.normKanal(state.kanal);
        let html = '<div class="row"><h2 class="grow" style="margin:0">Upgrades</h2><span class="pt-big">⭐ ' + c.punkte + '</span><button class="ghost" id="shop-close">Schliessen ✕</button></div>' +
          '<p class="muted small">Du bekommst <b>1 ⭐ für jede komplett grüne Reihe</b> (bzw. Gruppe), dazu <b>+1 ⭐</b> fürs Wochenziel (3 Live-Tage) und für jeden neuen Titel. Wähle selbst, was du ausbaust!</p>';
        if (c.warnReihen.length) {
          html += '<div class="shop-warn">⚠️ ' + cap(c.warnReihen.map(w => esc(w.text)).join(', ')) +
            (c.warnReihen.length === 1 ? ' wackelt.' : ' wackeln.') +
            (c.warnUpgrade ? ' Dein letztes Upgrade <b>«' + esc(c.warnUpgrade.name) + '»</b> blinkt rot. Wird dort noch eine Rechnung gelb, ist es weg. Übe sie, dann ist alles wieder sicher.' : '') + '</div>';
        }
        const TABS = [['setup', '🎙️ Setup'], ['avatar', '👕 Avatar'], ['layout', '🎨 Layout'], ['kanal', '✨ Kanal und Prestige']];
        html += '<div class="tabs" style="margin-top:.75rem">' + TABS.map(t => '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</button>').join('') + '</div>';
        if (tab === 'avatar') {
          html += '<p class="muted small">Kleidung und Accessoires trägt dein Avatar im Stream. Neue Frisuren und Haarfarben wählst du nach dem Kauf unter <b>🧑 Avatar</b>.</p>';
        } else if (tab === 'kanal') {
          html += '<p class="muted small">Extras für deinen Kanal, sichtbar im Handy und auf der Stream-Wand der Klasse.</p>';
        } else if (tab === 'setup') {
          html += '<div class="av-row"><b>LED-Farbe (gratis)</b><div class="swatches" data-k="led">' +
            ['#8b6cff', '#ff6cb5', '#38bdf8', '#34d399', '#fbbf24', '#f87171', '#ffffff'].map(col => '<button class="swatch' + ((state.kanal.led || '#8b6cff') === col ? ' on' : '') + '" data-v="' + col + '" style="background:' + col + '"></button>').join('') + '</div></div>';
        } else {
          html += '<p class="muted small">Diese Upgrades siehst du beim <b>🔴 Online-Üben</b>.</p>';
        }
        const ownSet = c.owned;
        for (const u of Kanal.UPGRADES.filter(x => x.bereich === tab)) {
          const own = Kanal.besitz(k, u.id), show = Kanal.anzeige(k, u.id);
          const icon = u.bereich !== 'layout' && !u.freischalten && show ? Kanal.itemIcon(Kanal.neueIds(u, show)[0], { led: state.kanal.led, name }) : '';
          if (u.prestige) html += '<div class="shop-sub">🏆 Prestige: die grossen Ziele</div>';
          html += '<div class="upg"><div class="upg-icon">' + (icon || '<span>' + u.icon + '</span>') + '</div><div class="upg-main"><b>' + esc(u.name) + '</b><div class="upg-steps">';
          if (own && !u.freischalten) html += '<button class="step' + (show === 0 ? ' on' : '') + '" data-u="' + u.id + '" data-lv="0">aus</button>';
          u.stufen.forEach((st, i) => {
            const lv = i + 1;
            if (lv <= own && u.freischalten) {
              html += '<span class="step owned on">✓ ' + esc(st.name) + '</span>';
            } else if (lv <= own) {
              html += '<button class="step owned' + (show === lv ? ' on' : '') + '" data-u="' + u.id + '" data-lv="' + lv + '">' + (show === lv ? '✓ ' : '') + esc(st.name) + '</button>';
            } else if (lv === own + 1) {
              const preis = Kanal.kosten(u, lv);
              html += '<button class="step buy" data-buy="' + u.id + '"' + (c.punkte >= preis ? '' : ' disabled') + '>' + esc(st.name) + ' <span>⭐ ' + preis + '</span></button>';
            } else {
              html += '<span class="step locked">🔒 ' + esc(st.name) + ' <span>⭐ ' + Kanal.kosten(u, lv) + '</span></span>';
            }
          });
          html += '</div>';
          // Farbwahl (gratis) für Layout-Upgrades
          if (u.bereich === 'layout' && show && Kanal.hatFarbe(u.id, u.stufen[show - 1].v)) {
            const akt = (k.farben || {})[u.id] || 'bunt';
            html += '<div class="farbwahl"><span class="muted small">Farbe:</span>' + Kanal.LAYOUT_FARBEN.map(col =>
              '<button class="swatch sm' + (akt === col ? ' on' : '') + (col === 'bunt' ? ' bunt' : '') + '" data-farbe="' + u.id + '" data-v="' + col + '"' +
              (col === 'bunt' ? ' title="bunt"' : ' style="background:' + col + '"') + '></button>').join('') + '</div>';
          }
          html += '</div></div>';
        }
        bg.querySelector('#shop').innerHTML = html;
        bg.querySelectorAll('[data-farbe]').forEach(b => b.addEventListener('click', () => {
          state.kanal = Kanal.farbeWaehlen(state.kanal, b.dataset.farbe, b.dataset.v);
          draw(); saveProfile(null, state.kanal);
        }));
        bg.querySelector('#shop-close').addEventListener('click', close);
        bg.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
        bg.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', async () => {
          const neu = Kanal.kaufen(state.kanal, b.dataset.buy);
          if (!neu) return;
          state.kanal = neu;
          const u = Kanal.UPG[b.dataset.buy];
          state.chat = (state.chat || []).concat([{ user: 'zahlenfan_07', color: '#6ee7ff', text: 'neues Upgrade: ' + u.stufen[Kanal.besitz(neu, u.id) - 1].name + ' 😍🔥' }]).slice(-5);
          draw(); renderKanal();
          const err = await saveProfile(null, neu);
          if (err) alertBox('Das Upgrade konnte nicht gespeichert werden. (' + err + ')');
        }));
        bg.querySelectorAll('.step[data-lv]').forEach(b => b.addEventListener('click', () => {
          state.kanal = Kanal.waehlen(state.kanal, b.dataset.u, +b.dataset.lv);
          draw(); renderKanal(); saveProfile(null, state.kanal);
        }));
        bg.querySelectorAll('[data-k="led"] button').forEach(b => b.addEventListener('click', () => {
          state.kanal = Object.assign({}, Kanal.normKanal(state.kanal), { led: b.dataset.v });
          draw(); renderKanal(); saveProfile(null, state.kanal);
        }));
      };
      draw();
    });
  }

  function alertBox(text) {
    modal('<h2>Hoppla</h2><p class="muted">' + esc(text) + '</p><div class="row end"><button id="ab-ok">OK</button></div>', (bg, close) => bg.querySelector('#ab-ok').addEventListener('click', close));
  }

  function renderHeatmap() {
    const id = state.viewBereich;
    const b = id ? Facts.bereich(id) : null;
    $('view-name').textContent = b && Facts.teile(state.wahl).length < 2 ? b.name : '';
    if (!b) { $('home-heatmap').innerHTML = ''; return; }
    const ziel = state.settings.ziel;
    if (b.einmaleins) {
      const reihen = Facts.gruppen(state.settings, id).map(g => +g.id);
      Heatmap.render($('home-heatmap'), reihen, b.einmaleins, k => {
        const { reihe, faktor } = Facts.parse(k);
        const tip = b.einmaleins === 'm' ? esc(Facts.label(k)) : esc(Facts.label(k, false)) + '<br>' + esc(Facts.label(k, true));
        const st = Facts.status(state.stats[k], ziel);
        return { cls: st, text: reihe * faktor, tip: '<b>' + tip + '</b><br>' + Facts.STATUS_TEXT[st] };
      });
    } else {
      Heatmap.kacheln($('home-heatmap'), Facts.gruppen(state.settings, id), k => {
        const st = Facts.status(state.stats[k], ziel);
        return { cls: st, text: Facts.kachelText(k), tip: '<b>' + esc(Facts.label(k)) + '</b><br>' + Facts.STATUS_TEXT[st] };
      });
    }
  }

  // ---------------- Layout-Upgrades beim Online-Üben ----------------
  function applyLayout(L) {
    L = L || {};
    const card = document.querySelector('.card.play');
    card.dataset.tasten = L.tasten || '';
    card.dataset.zeit = L.zeitbalken || '';
    document.body.dataset.hg = L.hintergrund || '';
    const F = L.farben || {};
    const setF = (el, attr, v, prop) => { if (v) { el.dataset[attr] = '1'; el.style.setProperty(prop, v); } else { delete el.dataset[attr]; el.style.removeProperty(prop); } };
    setF(card, 'tfarbe', F.tasten, '--tc');
    setF(card, 'zfarbe', F.zeitbalken, '--zc');
    setF(document.body, 'hfarbe', F.hintergrund, '--hc');
    state.treffer = L.treffer || null;
    const fc = $('facecam');
    fc.classList.toggle('hidden', !L.facecam);
    if (L.facecam) fc.innerHTML = Kanal.avatarHead(state.avatar || Kanal.DEFAULT_AVATAR, state.owned);
    const lc = $('live-chat'), lf = $('live-followers');
    lc.classList.toggle('hidden', !L.livechat);
    lf.classList.toggle('hidden', !L.livechat);
    lc.innerHTML = '';
    state.liveChat = !!L.livechat;
    if (L.livechat) {
      state.liveFollowers = state.round && state.round.kanalBefore ? state.round.kanalBefore.followers : 0;
      lf.textContent = '👥 ' + Kanal.fmtFollower(state.liveFollowers);
    }
  }

  // Effekt bei richtiger, schneller Antwort
  function trefferEffekt() {
    if (state.round && state.round.offline) return;
    const card = document.querySelector('.card.play');
    if ($('facecam') && !$('facecam').classList.contains('hidden')) {
      $('facecam').classList.remove('jubel'); void $('facecam').offsetWidth; $('facecam').classList.add('jubel');
    }
    if (state.liveChat) {
      const m = Kanal.randomPositiv();
      const d = document.createElement('div');
      d.className = 'lc-msg';
      d.innerHTML = '<b style="color:' + m.color + '">' + esc(m.user) + '</b> ' + esc(['W', 'GG 🔥', '🔥🔥', 'stark!', 'sitzt 💪', 'easy', '👑', 'let\'s go'][Math.floor(Math.random() * 8)]);
      $('live-chat').appendChild(d);
      while ($('live-chat').children.length > 3) $('live-chat').removeChild($('live-chat').firstChild);
      state.liveFollowers += 1 + Math.floor(Math.random() * 3);
      $('live-followers').textContent = '👥 ' + Kanal.fmtFollower(state.liveFollowers);
    }
    const t = state.treffer;
    if (!t) return;
    if (t === 'leuchten') { card.classList.remove('glow'); void card.offsetWidth; card.classList.add('glow'); return; }
    const n = t === 'konfetti' ? 26 : 10;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span');
      e.className = 'fx ' + (t === 'konfetti' ? 'fx-konfetti' : 'fx-funke');
      if (t === 'konfetti') e.style.background = ['#ffd36b', '#ff6cb5', '#6ee7ff', '#a3ff8f', '#8b6cff'][i % 5];
      else e.textContent = '✨';
      const box = $('answer-box').getBoundingClientRect(), cb = card.getBoundingClientRect();
      e.style.left = (box.left - cb.left + box.width / 2) + 'px';
      e.style.top = (box.top - cb.top + box.height / 2) + 'px';
      e.style.setProperty('--dx', (Math.random() * 240 - 120) + 'px');
      e.style.setProperty('--dy', (Math.random() * -160 - 30) + 'px');
      e.style.setProperty('--r', (Math.random() * 540 - 270) + 'deg');
      card.appendChild(e);
      setTimeout(() => e.remove(), 900);
    }
  }

  // ---------------- Runde ----------------
  const WEIGHT = { none: 4, red: 7, orange: 3, green: 0.4 };

  function poolFor(choice) {
    const gr = Facts.gruppen(state.settings, state.wahl);
    if (choice === 'alle') return gr.flatMap(g => g.facts);
    const g = gr.find(x => x.id === choice);
    return g ? g.facts : [];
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
    if (!state.wahl) return;
    // Online immer alles gemischt, offline nach Wahl
    let pool = poolFor(offline ? $('sel-reihe').value : 'alle');
    if (!pool.length) return;
    if (offline) pool = offlinePool(pool);
    state.lastOffline = offline;
    $('offline-badge').classList.toggle('hidden', !offline);
    document.querySelector('.card.play').classList.toggle('offline', offline);
    state.round = {
      offline, pool, wahl: state.wahl, n: state.settings.aufgaben_pro_runde, i: 0, results: [], recent: [], used: {},
      retry: [], current: null, input: '', t0: 0, locked: false, correcting: false, timerId: null,
      greenBefore: new Set(Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green')),
      kanalBefore: kanalState()
    };
    applyLayout(offline ? {} : state.round.kanalBefore.layout);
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
    const flip = Facts.istEinmaleins(k) && Math.random() < 0.5;
    const q = Facts.question(k, flip);
    const mode = q.typ === 'janein' ? 'janein' : Facts.tasten(Facts.bereichOf(k));
    R.current = { fact: k, flip, q, mode, limit: Facts.zeitlimit(k, state.settings, flip, q) };
    R.input = '';
    R.locked = false;
    R.correcting = false;
    setKeypad(mode);
    $('question').innerHTML = (q.html || esc(q.text)) + (q.eq ? ' =' : '');
    $('question').classList.toggle('lang', q.text.length > 8);
    $('question-sub').textContent = q.sub || '';
    $('answer-unit').textContent = q.einheit || '';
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

  // Tastatur: basis = Ziffern; extra = mit Minus und Komma (Abschicken mit OK); janein = zwei Knöpfe
  function setKeypad(mode) {
    const kp = $('keypad');
    if (kp.dataset.mode === mode) return;
    kp.dataset.mode = mode;
    const B = (k, t, cls) => '<button data-k="' + k + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</button>';
    if (mode === 'janein') kp.innerHTML = B('ja', 'Ja', 'jn ja') + B('nein', 'Nein', 'jn nein');
    else if (mode === 'extra') kp.innerHTML = B(7, 7) + B(8, 8) + B(9, 9) + B('del', '⌫', 'sym') + B(4, 4) + B(5, 5) + B(6, 6) + B('neg', '−', 'sym') +
      B(1, 1) + B(2, 2) + B(3, 3) + B('komma', ',', 'sym') + B(0, 0, 'wide') + B('ok', 'OK', 'ok wide');
    else kp.innerHTML = B(7, 7) + B(8, 8) + B(9, 9) + B(4, 4) + B(5, 5) + B(6, 6) + B(1, 1) + B(2, 2) + B(3, 3) + B('del', '⌫') + B(0, 0) + B('ok', 'OK', 'ok');
  }

  function showInput() {
    const R = state.round;
    $('answer-box').textContent = R.input === 'ja' ? 'Ja' : R.input === 'nein' ? 'Nein' : R.input;
  }

  function press(k) {
    const R = state.round;
    if (!R || R.locked) return;
    const mode = R.current.mode;
    if (k === 'ja' || k === 'nein') {
      if (mode !== 'janein') return;
      R.input = k; showInput();
      return R.correcting ? checkCorrection() : submitAnswer();
    }
    if (mode === 'janein') return;
    if (k === 'del') R.input = R.input.slice(0, -1);
    else if (k === 'ok') return R.correcting ? checkCorrection() : submitAnswer();
    else if (k === 'neg') { if (mode !== 'extra') return; R.input = R.input[0] === '−' ? R.input.slice(1) : '−' + R.input; }
    else if (k === 'komma') { if (mode !== 'extra' || R.input.includes(',')) return; R.input += (R.input === '' || R.input === '−' ? '0,' : ','); }
    else if (R.input.length < 8) R.input += k;
    showInput();
    // Nur Ziffern-Tastatur: automatisch abschicken, sobald so viele Ziffern wie im Resultat getippt sind
    if (mode === 'basis' && k !== 'del' && R.input.length >= R.current.q.antwort.length) {
      if (R.correcting) checkCorrection(); else submitAnswer();
    }
  }

  // Nach einem Fehler: richtige Lösung selbst eintippen, dann geht es weiter
  function checkCorrection() {
    const R = state.round;
    if (!R.input) return;
    if (Facts.richtig(R.input, R.current.q)) {
      R.correcting = false;
      R.locked = true;
      $('answer-box').className = 'answer-box ok';
      $('feedback').textContent = '✓ Genau, ' + (R.current.q.label || Facts.label(R.current.fact, R.current.flip));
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
    const correct = Facts.richtig(R.input, R.current.q);
    const limit = R.current.limit;
    // offline zählt jede richtige Antwort, Zeit spielt keine Rolle
    const fast = correct && (R.offline || ms <= limit * 1000);
    R.results.push({ fact: R.current.fact, flip: R.current.flip, correct, ms, fast, limit });

    // lokale Statistik sofort nachführen (Server rechnet gleich); offline wird nichts verändert
    if (!R.offline) {
      const st = Facts.applyAnswer(state.stats[R.current.fact], correct, fast, Facts.zielFor(R.current.fact, state.settings));
      st.last_ms = ms;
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
      trefferEffekt();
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
      $('feedback').innerHTML = R.current.q.typ === 'janein'
        ? '✗ Richtig ist: <b>' + esc(R.current.q.satz) + '</b>. Tippe «' + R.current.q.antwort + '».'
        : '✗ Richtig ist <b>' + esc(R.current.q.label || Facts.label(R.current.fact, R.current.flip)) + '</b>. Tippe es ein.';
      if (R.offline) {
        // Rechentipp zeigen und die Rechnung früher wiederholen
        const t = document.createElement('div');
        t.className = 'tipp';
        t.textContent = '💡 ' + (R.current.q.tipp || Facts.tipp(R.current.fact, R.current.flip));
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
        await API.studentSubmit(state.code, R.results.map(r => ({ fact: r.fact, flip: r.flip, correct: r.correct, ms: r.ms, limit: r.limit })));
        await loadStats();
        await loadSessions();
      } catch (e) {
        $('res-error').textContent = 'Speichern hat nicht geklappt: ' + e.message;
      }
    }
    // Stream-Recap
    const c0 = R.kanalBefore, c1 = kanalState();
    const ev = (state.pendingEvents || []); state.pendingEvents = [];
    const diff = c1.followers - c0.followers;
    const plus = ev.filter(e => e.typ === 'punkt' || e.typ === 'bonus');
    const verlust = ev.filter(e => e.typ === 'verlust');
    const nowGreenAfter = Facts.allFacts(state.settings).filter(k => Facts.status(state.stats[k], state.settings.ziel) === 'green' && !R.greenBefore.has(k));
    const wackelnNeu = [...R.greenBefore].filter(k => Facts.status(state.stats[k], state.settings.ziel) !== 'green').length;
    $('recap').innerHTML =
      '<div class="recap-av">' + Kanal.avatarHead(state.avatar || Kanal.DEFAULT_AVATAR, state.owned) + '</div>' +
      '<div class="grow"><div class="muted small">@' + esc(Kanal.kanalName(state.me.nickname)) + ', Stream-Recap</div>' +
      '<b class="big ' + (diff >= 0 ? 'plus' : 'minus') + '">' + (diff >= 0 ? '+' : '−') + Kanal.fmtFollower(Math.abs(diff)) + ' Follower</b>' +
      (c1.titel !== c0.titel ? '<div>🎉 Du bist jetzt <b>' + esc(c1.titel) + '</b>!</div>' : '') +
      plus.map(e => '<div>⭐ +1 Upgrade-Punkt: ' + (e.typ === 'punkt' ? esc(cap(e.text)) + ' ist komplett grün!' : esc(e.grund)) + '</div>').join('') +
      (plus.length ? '<div class="small muted">Im 🛒 Upgrade-Shop kannst du die Punkte ausgeben.</div>' : '') +
      verlust.map(e => '<div class="minus">💥 ' + (e.upgrade ? '«' + esc(e.upgrade) + '» ist weg' : e.punkt ? '1 Upgrade-Punkt ist weg' : 'Die Reihe ist nicht mehr grün') +
        ', weil ' + esc(e.text) + ' wackelt. Mach sie wieder grün, dann bekommst du den Punkt zurück 💜</div>').join('') +
      (!verlust.length && c1.warnUpgrade ? '<div class="small" style="color:#fca5a5">⚠️ «' + esc(c1.warnUpgrade.name) + '» blinkt rot: Eine Reihe wackelt. Übe sie, sonst ist es weg.</div>' : '') +
      (diff === 0 && !plus.length && !verlust.length ? '<div class="small muted">Alles grün gehalten, deine Community bleibt dir treu 💜 Neue Follower gibt es für neue grüne Rechnungen.</div>' : '') +
      '</div>';
    state.chat = Kanal.recapChat({
      neuGruen: nowGreenAfter.map(k => Facts.shortText(k)),
      punkte: plus.length, verlust: verlust.length, warn: !!c1.warnUpgrade,
      neuerTitel: c1.titel !== c0.titel && c1.followers > c0.followers ? c1.titel : null,
      verloren: wackelnNeu, wocheTage: c1.wocheTage,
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
      '<div class="recap-av">' + Kanal.avatarHead(state.avatar || Kanal.DEFAULT_AVATAR, state.owned) + '</div>' +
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
    else if (e.key === '-') press('neg');
    else if (e.key === ',' || e.key === '.') press('komma');
    else if (e.key === 'j') press('ja');
    else if (e.key === 'n') press('nein');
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
