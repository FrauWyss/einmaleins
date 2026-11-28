// «Dein Kanal»: Handy mit Stream-Setup, Followern und positivem Chat
// Jede komplett grüne Reihe in einer Stufe schaltet einen Gegenstand frei (4 Stufen ⋅ 10 Reihen = 40).
(function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- Gegenstände ----------------
  // stufe + reihe: welche grüne Reihe den Gegenstand freischaltet
  // (Stufen 1 und 2: Reihen 1 bis 10; Stufen 3 und 4: Reihen 11 bis 20)
  const ITEMS = [
    // Stufe 1: Basics
    { id: 'monitor', name: 'Bildschirm', stufe: 1, reihe: 1 },
    { id: 'stuhl', name: 'Gaming-Stuhl', stufe: 1, reihe: 2 },
    { id: 'mikro', name: 'Mikrofon', stufe: 1, reihe: 3 },
    { id: 'webcam', name: 'Webcam', stufe: 1, reihe: 4 },
    { id: 'headset', name: 'Headset', stufe: 1, reihe: 5 },
    { id: 'ringlicht', name: 'Ringlicht', stufe: 1, reihe: 6 },
    { id: 'led', name: 'LED-Streifen', stufe: 1, reihe: 7 },
    { id: 'monitor2', name: 'Zweiter Bildschirm', stufe: 1, reihe: 8 },
    { id: 'poster', name: 'Poster', stufe: 1, reihe: 9 },
    { id: 'tastatur', name: 'RGB-Tastatur', stufe: 1, reihe: 10 },
    // Stufe 2: Style
    { id: 'neon', name: 'Neon-Schild mit Kanalname', stufe: 2, reihe: 1 },
    { id: 'pflanze', name: 'Pflanze', stufe: 2, reihe: 2 },
    { id: 'sitzsack', name: 'Sitzsack', stufe: 2, reihe: 3 },
    { id: 'lavalampe', name: 'Lavalampe', stufe: 2, reihe: 4 },
    { id: 'regal', name: 'Regal mit Figuren', stufe: 2, reihe: 5 },
    { id: 'teppich', name: 'Teppich', stufe: 2, reihe: 6 },
    { id: 'katze', name: 'Katze', stufe: 2, reihe: 7 },
    { id: 'fenster', name: 'Fenster mit Skyline', stufe: 2, reihe: 8 },
    { id: 'kuehlschrank', name: 'Mini-Kühlschrank', stufe: 2, reihe: 9 },
    { id: 'pluesch', name: 'Plüschtier', stufe: 2, reihe: 10 },
    // Stufe 3: Profi
    { id: 'kamera', name: 'Profi-Kamera', stufe: 3, reihe: 11 },
    { id: 'studiomikro', name: 'Studio-Mikro mit Schwenkarm', stufe: 3, reihe: 12 },
    { id: 'paneele', name: 'Akustik-Paneele', stufe: 3, reihe: 13 },
    { id: 'ultrawide', name: 'Ultrawide-Bildschirm', stufe: 3, reihe: 14 },
    { id: 'pc', name: 'PC mit RGB', stufe: 3, reihe: 15 },
    { id: 'merch', name: 'Merch-Regal', stufe: 3, reihe: 16 },
    { id: 'studiolicht', name: 'Studio-Lampen', stufe: 3, reihe: 17 },
    { id: 'mischpult', name: 'Mischpult', stufe: 3, reihe: 18 },
    { id: 'vr', name: 'VR-Brille', stufe: 3, reihe: 19 },
    { id: 'pokale', name: 'Pokale', stufe: 3, reihe: 20 },
    // Stufe 4: Legende
    { id: 'fanart', name: 'Fan-Art-Wand', stufe: 4, reihe: 11 },
    { id: 'disco', name: 'Discokugel', stufe: 4, reihe: 12 },
    { id: 'lichterkette', name: 'Lichterkette', stufe: 4, reihe: 13 },
    { id: 'aquarium', name: 'Aquarium', stufe: 4, reihe: 14 },
    { id: 'goldstuhl', name: 'Goldener Stuhl', stufe: 4, reihe: 15 },
    { id: 'drohne', name: 'Drohne', stufe: 4, reihe: 16 },
    { id: 'konfetti', name: 'Konfetti', stufe: 4, reihe: 17 },
    { id: 'pokal', name: 'Riesenpokal', stufe: 4, reihe: 18 },
    { id: 'krone', name: 'Krone', stufe: 4, reihe: 19 },
    { id: 'loft', name: 'Umzug ins Loft', stufe: 4, reihe: 20 }
  ];

  // ---------------- Ruhm ----------------
  const RUHM = [
    { ab: 0, titel: 'Newcomer' },
    { ab: 1000, titel: 'Aufsteiger:in' },
    { ab: 10000, titel: 'Creator', plakette: 'bronze' },
    { ab: 100000, titel: 'Partner', plakette: 'silber' },
    { ab: 1000000, titel: 'Star', plakette: 'gold' },
    { ab: 10000000, titel: 'Legende', plakette: 'diamant' }
  ];

  function ruhm(followers) {
    let r = RUHM[0];
    for (const x of RUHM) if (followers >= x.ab) r = x;
    return r;
  }

  function fmtFollower(n) {
    n = Math.max(0, Math.round(n));
    if (n >= 1e6) return (Math.floor(n / 1e5) / 10).toString().replace('.', ',') + ' Mio.';
    if (n >= 1e4) return Math.floor(n / 1e3) + 'K';
    if (n >= 1e3) return (Math.floor(n / 100) / 10).toString().replace('.', ',') + 'K';
    return String(n);
  }

  function kanalName(nickname) {
    const clean = String(nickname || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9]/g, '');
    return 'Math' + (clean ? clean[0].toUpperCase() + clean.slice(1) : 'Star');
  }

  // ---------------- Avatar ----------------
  // Comic-Stil: kräftige Umrisse, harte Schatten, eher realistische Proportionen
  const AVATAR_OPTIONEN = {
    haut: ['#f3d2bd', '#e2b08e', '#c68a5e', '#9a6440', '#6e4429', '#4a2c1a'],
    frisur: ['fade', 'scheitel', 'lang', 'locken', 'bun', 'cap'],
    haar: ['#1c1714', '#4e3020', '#8f5a32', '#d9b46a', '#b8402f', '#8b6cff', '#4fb3d9'],
    farbe: ['#8b6cff', '#ff6cb5', '#38bdf8', '#34d399', '#fbbf24', '#f87171', '#2d2d36', '#e9e6e0'],
    brille: [false, true]
  };
  const AVATAR_NAMEN = { fade: 'Fade', scheitel: 'Mittelscheitel', lang: 'Lang', locken: 'Locken', bun: 'Messy Bun', cap: 'Cap' };
  const DEFAULT_AVATAR = { haut: '#e2b08e', frisur: 'fade', haar: '#4e3020', farbe: '#8b6cff', brille: false };

  // Farbe abdunkeln bzw. aufhellen (f < 0 dunkler)
  function tone(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // Figur sitzt auf dem Stuhl, schaut in die Kamera und hält ein Gamepad. Mitte x=150.
  function avatarSvg(av, opt) {
    av = Object.assign({}, DEFAULT_AVATAR, av || {});
    if (!AVATAR_NAMEN[av.frisur]) av.frisur = 'fade';
    const L = 'stroke="#111" stroke-width="2" stroke-linejoin="round"';
    const dy = opt.hocker ? 10 : 0;
    const sk = av.haut, skS = tone(sk, -0.22), hd = av.farbe, hdS = tone(hd, -0.28), hdH = tone(hd, 0.18);
    const hr = av.haar, hrS = tone(hr, -0.3), hrH = tone(hr, 0.28);
    let s = '<g transform="translate(0 ' + dy + ')">';

    // lange Haare hinten
    if (av.frisur === 'lang') s += '<path d="M135 200 q-6 34 -2 52 l34 0 q4 -18 -2 -52z" fill="' + hrS + '" ' + L + '/>';

    // Oberkörper (Hoodie) mit Schattenseite
    s += '<path d="M114 304 q-4 -46 8 -62 q10 -8 28 -10 q18 2 28 10 q12 16 8 62z" fill="' + hd + '" ' + L + '/>';
    s += '<path d="M150 232 q18 2 28 10 q12 16 8 62 h-22 q6 -40 -14 -72z" fill="' + hdS + '"/>';
    // Kapuze um den Hals
    s += '<path d="M134 236 q16 16 32 0 q-2 -8 -16 -9 q-14 1 -16 9z" fill="' + hdS + '" ' + L + '/>';
    // Hals mit Schatten
    s += '<path d="M143 218 h14 v16 q-7 5 -14 0z" fill="' + sk + '" ' + L + '/><path d="M143 222 q7 6 14 0 v4 q-7 5 -14 0z" fill="' + skS + '"/>';
    // Bändel
    s += '<path d="M145 240 v16 M155 240 v14" stroke="#f4f4f4" stroke-width="2"/><circle cx="145" cy="257" r="1.6" fill="#f4f4f4"/><circle cx="155" cy="255" r="1.6" fill="#f4f4f4"/>';
    // Glanzkante
    s += '<path d="M124 252 q-4 20 -3 44" stroke="' + hdH + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    // Arme, angewinkelt zum Gamepad
    s += '<path d="M122 246 q-14 18 -10 40 q2 8 14 6 l18 -4" fill="none" stroke="#111" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M122 246 q-14 18 -10 40 q2 8 14 6 l18 -4" fill="none" stroke="' + hd + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="M178 246 q14 18 10 40 q-2 8 -14 6 l-18 -4" fill="none" stroke="#111" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M178 246 q14 18 10 40 q-2 8 -14 6 l-18 -4" fill="none" stroke="' + hdS + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
    // Gamepad mit Händen
    s += '<path d="M134 282 q16 -6 32 0 q8 2 7 10 q-1 8 -8 6 l-6 -4 h-18 l-6 4 q-7 2 -8 -6 q-1 -8 7 -10z" fill="#1d1d24" ' + L + '/>' +
      '<circle cx="142" cy="287" r="1.8" fill="#6ee7ff"/><circle cx="160" cy="286" r="1.4" fill="#ff6cb5"/><circle cx="163" cy="289" r="1.4" fill="#ffd36b"/>';
    s += '<ellipse cx="133" cy="290" rx="6" ry="5" fill="' + sk + '" ' + L + '/><ellipse cx="167" cy="290" rx="6" ry="5" fill="' + skS + '" ' + L + '/>';

    // Kopf: ovale Form mit Kinn
    s += '<path d="M136 199 q0 -20 14 -20 q14 0 14 20 q0 14 -6 19 q-4 4 -8 4 q-4 0 -8 -4 q-6 -5 -6 -19z" fill="' + sk + '" ' + L + '/>';
    // Ohren
    s += '<path d="M136 200 q-5 -1 -4 5 q1 5 5 5" fill="' + sk + '" ' + L + '/><path d="M164 200 q5 -1 4 5 q-1 5 -5 5" fill="' + skS + '" ' + L + '/>';
    // Schattenseite im Gesicht
    s += '<path d="M156 182 q8 4 8 17 q0 14 -6 19 q-4 4 -8 4 q6 -8 7 -18 q1 -14 -1 -22z" fill="' + skS + '"/>';
    // Augenbrauen (selbstbewusst)
    s += '<path d="M140 196 l7 -1.5 M153 194.5 l7 1.5" stroke="' + hrS + '" stroke-width="2.4" stroke-linecap="round"/>';
    // Augen
    s += '<path d="M141 200 q3 -2 6 0 q-3 1.6 -6 0z" fill="#fff" stroke="#111" stroke-width="1"/><circle cx="144" cy="200" r="1.2" fill="#111"/>' +
      '<path d="M153 200 q3 -2 6 0 q-3 1.6 -6 0z" fill="#fff" stroke="#111" stroke-width="1"/><circle cx="156" cy="200" r="1.2" fill="#111"/>';
    // Nase und Mund (leichtes Grinsen)
    s += '<path d="M151 202 l1.5 6 h-3" stroke="' + tone(sk, -0.4) + '" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<path d="M145 213 q5 2 10 -1" stroke="#5a2a20" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    if (av.brille) {
      s += '<rect x="139" y="196.5" width="10" height="7" rx="1.5" fill="#000" fill-opacity=".25" stroke="#111" stroke-width="1.6"/>' +
        '<rect x="151" y="196.5" width="10" height="7" rx="1.5" fill="#000" fill-opacity=".25" stroke="#111" stroke-width="1.6"/><path d="M149 199 h2" stroke="#111" stroke-width="1.6"/>';
    }

    // Haare vorne
    if (av.frisur === 'fade') {
      s += '<path d="M136 196 q-1 -18 14 -19 q15 1 14 19 q-2 -4 -3 -8 q-10 -4 -22 0 q-1 4 -3 8z" fill="' + hrS + '" ' + L + '/>' +
        '<path d="M139 188 q2 -12 12 -12 q11 0 13 9 q-4 -3 -10 -2 q-8 -2 -15 5z" fill="' + hr + '" stroke="#111" stroke-width="1.5"/>' +
        '<path d="M145 181 q6 -3 12 -1" stroke="' + hrH + '" stroke-width="1.6" fill="none"/>';
    } else if (av.frisur === 'scheitel') {
      s += '<path d="M135 202 q-3 -24 15 -25 q18 1 15 25 q-3 -10 -6 -14 q-3 -4 -9 -6 q-6 2 -9 6 q-3 4 -6 14z" fill="' + hr + '" ' + L + '/>' +
        '<path d="M150 177 v6" stroke="#111" stroke-width="1.5"/><path d="M140 186 q3 -5 7 -6 M160 186 q-3 -5 -7 -6" stroke="' + hrH + '" stroke-width="1.6" fill="none"/>';
    } else if (av.frisur === 'lang') {
      s += '<path d="M134 214 q-4 -38 16 -38 q20 0 16 38 q-2 -16 -6 -22 q-6 -6 -10 -8 q-4 3 -10 8 q-4 6 -6 22z" fill="' + hr + '" ' + L + '/>' +
        '<path d="M150 176 l-1 8" stroke="#111" stroke-width="1.5"/><path d="M141 190 q2 -8 7 -11" stroke="' + hrH + '" stroke-width="1.8" fill="none"/>';
    } else if (av.frisur === 'locken') {
      s += '<path d="M136 196 q-1 -6 0 -9 l3 0 q-1 6 -3 9z M164 196 q1 -6 0 -9 l-3 0 q1 6 3 9z" fill="' + hrS + '"/>';
      [[140, 186], [146, 181], [153, 180], [159, 184], [143, 191], [157, 190], [150, 185]].forEach(([x, y]) => {
        s += '<circle cx="' + x + '" cy="' + y + '" r="5.2" fill="' + hr + '" stroke="#111" stroke-width="1.5"/>';
      });
      s += '<path d="M145 180 q3 -2 6 0 M154 182 q3 -1 5 1" stroke="' + hrH + '" stroke-width="1.3" fill="none"/>';
    } else if (av.frisur === 'bun') {
      s += '<ellipse cx="152" cy="173" rx="8" ry="6" fill="' + hr + '" ' + L + '/><path d="M147 171 q4 -3 9 0" stroke="' + hrH + '" stroke-width="1.4" fill="none"/>' +
        '<path d="M135 200 q-2 -22 15 -22 q17 0 15 22 q-4 -10 -15 -12 q-11 2 -15 12z" fill="' + hr + '" ' + L + '/>' +
        '<path d="M137 196 q-2 8 0 14 M163 196 q2 8 0 14" stroke="' + hr + '" stroke-width="2" fill="none"/>';
    } else if (av.frisur === 'cap') {
      s += '<path d="M136 197 q-1 -6 1 -9 h3 q-2 5 -2 9z M164 197 q1 -6 -1 -9 h-3 q2 5 2 9z" fill="' + hr + '" stroke="#111" stroke-width="1"/>' +
        '<path d="M135 192 q0 -16 15 -16 q15 0 15 16 q-15 -4 -30 0z" fill="' + hd + '" ' + L + '/>' +
        '<path d="M150 176 q15 0 15 16 q-6 -2 -12 -2 q2 -8 -3 -14z" fill="' + hdS + '"/>' +
        '<path d="M141 178 q-12 -4 -16 4 q6 2 15 0z" fill="' + hdS + '" ' + L + '/>' +
        '<path d="M144 184 h12" stroke="#111" stroke-width="1" opacity=".5"/>';
    }

    // Headset (wenn freigeschaltet): grosses Gaming-Headset
    if (opt.headset) {
      const led = opt.led || '#8b6cff';
      s += '<path d="M133 202 q-2 -30 17 -30 q19 0 17 30" stroke="#111" stroke-width="5" fill="none"/>' +
        '<path d="M133 202 q-2 -30 17 -30 q19 0 17 30" stroke="#2f2f38" stroke-width="3" fill="none"/>' +
        '<rect x="128" y="196" width="9" height="15" rx="4" fill="#2f2f38" ' + L + '/><rect x="163" y="196" width="9" height="15" rx="4" fill="#2f2f38" ' + L + '/>' +
        '<rect x="130" y="199" width="2.5" height="9" rx="1" fill="' + led + '"/><rect x="167.5" y="199" width="2.5" height="9" rx="1" fill="' + led + '"/>' +
        '<path d="M133 209 q2 10 10 10" stroke="#111" stroke-width="1.8" fill="none"/><circle cx="144" cy="219" r="2" fill="#2f2f38" stroke="#111"/>';
    }
    s += '</g>';
    return '<g class="avatar">' + s + '</g>';
  }

  let PARTS = {};
  const DEFS = '<defs>' +
      '<linearGradient id="wand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2b33"/><stop offset="1" stop-color="#3a3a44"/></linearGradient>' +
      '<linearGradient id="boden" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2d24"/><stop offset="1" stop-color="#1e1813"/></linearGradient>' +
      '<linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b4cff"/><stop offset=".5" stop-color="#2ec5d3"/><stop offset="1" stop-color="#ff6cb5"/></linearGradient>' +
      '<linearGradient id="rgb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff4d4d"/><stop offset=".25" stop-color="#ffd36b"/><stop offset=".5" stop-color="#a3ff8f"/><stop offset=".75" stop-color="#6ee7ff"/><stop offset="1" stop-color="#8b6cff"/></linearGradient>' +
      '<filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '</defs>';

  // ---------------- Szene (SVG) ----------------
  // Koordinaten: Raum 300 breit; Wand bis y=245, Boden darunter. Gruppe wird nach unten verschoben,
  // damit oben Platz für die Kopfzeile und unten für den Chat bleibt.
  function scene(owned, opt) {
    opt = opt || {};
    const has = id => owned.has(id);
    const warn = id => opt.warn && opt.warn.has(id);
    const led = opt.led || '#8b6cff';
    const name = esc(opt.name || 'MathStar');
    const plak = ruhm(opt.followers || 0);
    const loft = has('loft');
    let s = '';
    PARTS = {};
    const W = (id, svg) => {
      if (!has(id)) return '';
      PARTS[id] = svg;
      return '<g class="it' + (warn(id) ? ' warn' : '') + '" data-id="' + id + '">' + svg + '</g>';
    };

    // Wand und Boden
    if (loft) {
      PARTS.loft = '<rect x="0" y="0" width="60" height="40" fill="#3b2a26"/>' +
        [0, 12, 24].map((y, j) => [0, 24, 48].map(x => '<rect x="' + (x + 1 + (j % 2 ? -12 : 0)) + '" y="' + (y + 1) + '" width="22" height="10" rx="1" fill="#5a3a31"/>').join('')).join('') +
        '<rect x="30" y="4" width="26" height="32" fill="#0f1730" stroke="#111" stroke-width="2"/><rect x="34" y="18" width="5" height="18" fill="#26366a"/><rect x="42" y="12" width="6" height="24" fill="#22305a"/>';
      s += '<rect x="0" y="-110" width="300" height="355" fill="#3b2a26"/>';
      for (let y = -110; y < 245; y += 12) {
        for (let x = (y / 12) % 2 ? -12 : 0; x < 300; x += 24) {
          s += '<rect x="' + (x + 1) + '" y="' + y + '" width="22" height="10" rx="1" fill="#5a3a31" opacity=".55"/>';
        }
      }
    } else {
      s += '<rect x="0" y="-110" width="300" height="355" fill="url(#wand)"/>';
    }
    s += '<rect x="0" y="245" width="300" height="230" fill="url(#boden)"/>';
    s += '<rect x="0" y="242" width="300" height="5" fill="#141210"/>';
    // Bodenlinien (Parkett)
    for (let i = 0; i < 7; i++) s += '<line x1="' + (i * 50 - 30) + '" y1="247" x2="' + (i * 70 - 120) + '" y2="475" stroke="#000" stroke-opacity=".15"/>';

    // Ambient-Licht der LEDs
    if (has('led')) {
      s += '<rect x="0" y="-110" width="300" height="355" fill="' + led + '" opacity=".10"/>';
      s += W('led', '<rect x="0" y="-12" width="300" height="3" fill="' + led + '"/><rect x="0" y="-16" width="300" height="12" fill="' + led + '" opacity=".25" filter="url(#glow)"/>');
    }

    // Loft: grosses Fenster
    if (loft) {
      s += '<g><rect x="190" y="-40" width="104" height="150" fill="#0f1730" stroke="#111" stroke-width="4"/>' +
        '<rect x="196" y="60" width="10" height="50" fill="#1d2a50"/><rect x="210" y="35" width="14" height="75" fill="#22305a"/><rect x="228" y="50" width="12" height="60" fill="#1d2a50"/><rect x="244" y="20" width="16" height="90" fill="#26366a"/><rect x="264" y="45" width="12" height="65" fill="#1d2a50"/><rect x="278" y="30" width="12" height="80" fill="#22305a"/>' +
        '<g fill="#ffd36b" opacity=".8"><rect x="213" y="45" width="2" height="2"/><rect x="218" y="60" width="2" height="2"/><rect x="248" y="30" width="2" height="2"/><rect x="254" y="50" width="2" height="2"/><rect x="248" y="70" width="2" height="2"/><rect x="282" y="40" width="2" height="2"/></g>' +
        '<line x1="242" y1="-40" x2="242" y2="110" stroke="#111" stroke-width="3"/><line x1="190" y1="35" x2="294" y2="35" stroke="#111" stroke-width="3"/></g>';
    }

    // Studio-Lampen (oben)
    s += W('studiolicht', '<line x1="70" y1="-90" x2="70" y2="-40" stroke="#222"/><path d="M58 -40 h24 l-6 14 h-12z" fill="#2a2a2a"/><ellipse cx="70" cy="-24" rx="10" ry="3" fill="#fff6d8"/><path d="M60 -24 L40 60 L100 60 L80 -24z" fill="#fff6d8" opacity=".06"/>' +
      '<line x1="230" y1="-90" x2="230" y2="-40" stroke="#222"/><path d="M218 -40 h24 l-6 14 h-12z" fill="#2a2a2a"/><ellipse cx="230" cy="-24" rx="10" ry="3" fill="#fff6d8"/>');
    // Discokugel
    s += W('disco', '<line x1="150" y1="-90" x2="150" y2="-58" stroke="#888"/><circle cx="150" cy="-46" r="12" fill="#c9ccd6"/>' +
      '<path d="M138 -46 h24 M140 -52 h20 M140 -40 h20 M150 -58 v24 M144 -57 v22 M156 -57 v22" stroke="#8d92a3" stroke-width=".8"/>' +
      '<circle cx="146" cy="-50" r="2" fill="#fff"/><g fill="#fff" opacity=".7"><circle cx="40" cy="20" r="1.5"/><circle cx="260" cy="40" r="1.5"/><circle cx="90" cy="130" r="1.2"/><circle cx="220" cy="150" r="1.2"/><circle cx="180" cy="-10" r="1.5"/></g>');
    // Lichterkette
    s += W('lichterkette', '<path d="M0 -4 Q 37 10 75 -4 T 150 -4 T 225 -4 T 300 -4" fill="none" stroke="#333"/>' +
      [10, 30, 52, 75, 98, 120, 142, 165, 188, 210, 232, 255, 278].map((x, i) => '<circle cx="' + x + '" cy="' + (i % 3 === 1 ? 4 : 1) + '" r="3" fill="' + ['#ffd36b', '#ff6cb5', '#6ee7ff', '#a3ff8f'][i % 4] + '"/>').join(''));

    // Neon-Schild
    s += W('neon', '<text x="150" y="40" text-anchor="middle" font-family="ui-rounded, system-ui, sans-serif" font-weight="800" font-size="24" fill="#fff" stroke="' + led + '" stroke-width="1" filter="url(#glow)" style="letter-spacing:1px">' + name + '</text>' +
      '<text x="150" y="40" text-anchor="middle" font-family="ui-rounded, system-ui, sans-serif" font-weight="800" font-size="24" fill="#fff">' + name + '</text>');

    // Plaketten (nach Ruhm)
    const pl = ['bronze', 'silber', 'gold', 'diamant'];
    const plFarbe = { bronze: '#c98a4b', silber: '#d8dde6', gold: '#ffcf3f', diamant: '#8ff3ff' };
    const reached = pl.slice(0, Math.max(0, pl.indexOf(plak.plakette) + 1));
    reached.forEach((p, i) => {
      const x = 106 + i * 24;
      // Plakette: Rahmen mit Stern
      const cx = x + 9, cy = 65;
      const star = Array.from({ length: 10 }, (_, k) => {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 2.6 : 6;
        return (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
      }).join(' L ');
      s += '<g><rect x="' + x + '" y="54" width="18" height="22" rx="2" fill="#1b1b1f" stroke="' + plFarbe[p] + '" stroke-width="1.5"/>' +
        '<path d="M ' + star + ' Z" fill="' + plFarbe[p] + '"/></g>';
    });

    // Akustik-Paneele
    s += W('paneele', [[112, 92], [136, 92], [160, 92], [184, 92], [124, 112], [148, 112], [172, 112]].map(([x, y], i) =>
      '<rect x="' + x + '" y="' + y + '" width="20" height="17" rx="2" fill="' + (i % 2 ? '#3a3a46' : led) + '" opacity="' + (i % 2 ? 1 : .55) + '"/>').join(''));

    // Poster
    s += W('poster', '<rect x="14" y="28" width="38" height="52" rx="2" fill="#f4f1ea"/><rect x="18" y="32" width="30" height="34" fill="#ff6cb5"/>' +
      '<circle cx="33" cy="47" r="10" fill="#ffd36b"/><text x="33" y="76" text-anchor="middle" font-size="7" font-weight="800" fill="#333" font-family="system-ui">7⋅8=56</text>');
    // Merch-Regal
    s += W('merch', '<rect x="10" y="88" width="78" height="4" fill="#4a3b30"/>' +
      '<path d="M16 70 l6 -4 h8 l6 4 l-3 5 h-2 v12 h-12 v-12 h-2z" fill="' + led + '"/><text x="26" y="82" text-anchor="middle" font-size="5" fill="#fff" font-weight="800">M</text>' +
      '<rect x="44" y="74" width="12" height="14" rx="2" fill="#f4f1ea"/><path d="M56 77 a4 4 0 0 1 0 8" fill="none" stroke="#f4f1ea" stroke-width="2"/><rect x="64" y="72" width="16" height="16" rx="2" fill="#2d2d36"/><rect x="66" y="74" width="12" height="9" fill="' + led + '" opacity=".7"/>');
    // Ringlicht
    s += W('ringlicht', '<line x1="32" y1="140" x2="32" y2="245" stroke="#222" stroke-width="3"/><path d="M22 245 l10 -12 l10 12" stroke="#222" stroke-width="2" fill="none"/>' +
      '<circle cx="32" cy="124" r="16" fill="none" stroke="#fffaf0" stroke-width="5"/><circle cx="32" cy="124" r="22" fill="#fffaf0" opacity=".08"/>');
    // Fan-Art-Wand
    s += W('fanart', '<rect x="60" y="100" width="20" height="16" fill="#f4f1ea"/><circle cx="70" cy="108" r="4" fill="#ff6cb5"/>' +
      '<rect x="84" y="104" width="16" height="20" fill="#f4f1ea"/><path d="M87 120 l5 -9 l5 9z" fill="#6ee7ff"/><rect x="62" y="120" width="18" height="14" fill="#f4f1ea"/><path d="M66 131 q5 -10 10 0" stroke="#8b6cff" fill="none" stroke-width="2"/>');
    // Fenster (ohne Loft)
    if (!loft) {
      s += W('fenster', '<rect x="232" y="52" width="56" height="64" rx="3" fill="#0f1730" stroke="#d9d4cc" stroke-width="3"/>' +
        '<rect x="236" y="88" width="8" height="26" fill="#1d2a50"/><rect x="246" y="74" width="10" height="40" fill="#22305a"/><rect x="258" y="84" width="9" height="30" fill="#1d2a50"/><rect x="269" y="70" width="10" height="44" fill="#26366a"/>' +
        '<circle cx="276" cy="62" r="4" fill="#fff4c2"/><g fill="#ffd36b"><rect x="249" y="80" width="2" height="2"/><rect x="272" y="78" width="2" height="2"/><rect x="249" y="92" width="2" height="2"/></g>' +
        '<line x1="260" y1="52" x2="260" y2="116" stroke="#d9d4cc" stroke-width="2"/>');
    }
    // Drohne
    s += W('drohne', '<g transform="translate(200 70)"><rect x="-8" y="-3" width="16" height="6" rx="2" fill="#2d2d36"/><line x1="-14" y1="-5" x2="14" y2="-5" stroke="#555" stroke-width="1.5"/>' +
      '<ellipse cx="-14" cy="-7" rx="6" ry="1.5" fill="#aaa" opacity=".7"/><ellipse cx="14" cy="-7" rx="6" ry="1.5" fill="#aaa" opacity=".7"/><circle cx="0" cy="4" r="2" fill="#ff4d4d"/></g>');
    // Regal mit Figuren / Pokale
    if (has('regal') || has('pokale')) s += '<rect x="222" y="140" width="68" height="4" fill="#4a3b30"/>';
    s += W('regal', '<circle cx="230" cy="128" r="5" fill="#6ee7ff"/><rect x="226" y="132" width="8" height="8" rx="2" fill="#6ee7ff"/><circle cx="244" cy="130" r="4" fill="#ffd36b"/><rect x="240" y="133" width="8" height="7" rx="2" fill="#ff6cb5"/>');
    s += W('pluesch', '<circle cx="258" cy="131" r="7" fill="#c9a27e"/><circle cx="253" cy="125" r="3" fill="#c9a27e"/><circle cx="263" cy="125" r="3" fill="#c9a27e"/><circle cx="256" cy="130" r="1" fill="#222"/><circle cx="260" cy="130" r="1" fill="#222"/>');
    s += W('pokale', '<path d="M270 124 h12 v4 a6 6 0 0 1 -12 0z" fill="#ffcf3f"/><rect x="274" y="134" width="4" height="3" fill="#ffcf3f"/><rect x="271" y="137" width="10" height="3" fill="#b8902a"/>');

    // Pflanze (hinten links)
    s += W('pflanze', '<path d="M10 245 h20 l-3 -18 h-14z" fill="#b0623f"/><path d="M20 228 q-14 -20 -6 -40 q8 14 6 40z M20 228 q12 -24 4 -44 q-8 18 -4 44z M20 228 q-20 -6 -18 -22 q12 6 18 22z" fill="#3fae6a"/>');
    // Aquarium
    s += W('aquarium', '<rect x="258" y="212" width="40" height="30" rx="2" fill="#4fb3d9" opacity=".55" stroke="#9fd8ee"/><rect x="258" y="242" width="40" height="4" fill="#222"/>' +
      '<path d="M268 226 l6 -4 v8z" fill="#ff9a3c"/><circle cx="276" cy="226" r="3" fill="#ff9a3c"/><path d="M284 232 l5 -3 v6z" fill="#ffd36b"/><circle cx="290" cy="232" r="2.4" fill="#ffd36b"/>');

    // Schreibtisch (immer da)
    s += '<g class="desk"><rect x="55" y="212" width="6" height="50" fill="#3e3025"/><rect x="244" y="212" width="6" height="50" fill="#3e3025"/>' +
      '<rect x="45" y="203" width="215" height="10" rx="2" fill="#5a4636"/></g>';
    if (has('led')) s += '<rect x="50" y="213" width="205" height="2" fill="' + led + '" opacity=".9"/>';
    // Mini-Kühlschrank / PC unter dem Tisch
    s += W('kuehlschrank', '<rect x="66" y="222" width="30" height="34" rx="3" fill="#e9e6e0"/><rect x="66" y="232" width="30" height="1.5" fill="#bbb"/><rect x="90" y="236" width="2" height="8" fill="#999"/><circle cx="81" cy="227" r="2.5" fill="#ff6cb5"/>');
    s += W('pc', '<rect x="206" y="214" width="30" height="46" rx="3" fill="#15151b" stroke="#333"/><rect x="210" y="218" width="18" height="38" rx="2" fill="' + led + '" opacity=".35"/>' +
      '<circle cx="219" cy="228" r="6" fill="none" stroke="#6ee7ff" stroke-width="2"/><circle cx="219" cy="246" r="6" fill="none" stroke="#ff6cb5" stroke-width="2"/>');

    // Auf dem Tisch
    if (!has('monitor') && !has('ultrawide')) {
      // Newcomer: Handy auf Bücherstapel
      s += '<rect x="128" y="195" width="44" height="8" rx="1" fill="#c0504d"/><rect x="131" y="187" width="38" height="8" rx="1" fill="#4f81bd"/><rect x="129" y="180" width="41" height="7" rx="1" fill="#9bbb59"/>' +
        '<rect x="141" y="146" width="18" height="34" rx="3" fill="#111" stroke="#555"/><rect x="143" y="150" width="14" height="26" rx="1" fill="#2a2a3a"/><circle cx="150" cy="148" r="1" fill="#6ee7ff"/>';
    }
    if (has('ultrawide')) {
      s += W('ultrawide', '<rect x="92" y="140" width="112" height="56" rx="3" fill="#0b0b10" stroke="#555"/><rect x="95" y="143" width="106" height="50" fill="url(#screen)"/>' +
        '<path d="M95 180 l18 -14 l14 10 l20 -18 l18 12 l20 -6 l16 8 v21 h-106z" fill="#000" opacity=".25"/><rect x="144" y="196" width="10" height="7" fill="#333"/>');
    } else {
      s += W('monitor', '<rect x="110" y="146" width="80" height="52" rx="3" fill="#0b0b10" stroke="#555"/><rect x="113" y="149" width="74" height="46" fill="url(#screen)"/>' +
        '<path d="M113 182 l16 -12 l14 9 l18 -16 l26 18 v14 h-74z" fill="#000" opacity=".25"/><rect x="146" y="198" width="8" height="5" fill="#333"/>');
    }
    s += W('webcam', '<rect x="141" y="' + (has('ultrawide') ? 134 : 140) + '" width="18" height="7" rx="3" fill="#222"/><circle cx="150" cy="' + (has('ultrawide') ? 137.5 : 143.5) + '" r="2" fill="#4fb3d9"/><circle cx="156" cy="' + (has('ultrawide') ? 137.5 : 143.5) + '" r="1" fill="#ff4d4d"/>');
    s += W('monitor2', '<rect x="198" y="156" width="46" height="40" rx="3" fill="#0b0b10" stroke="#555"/><rect x="201" y="159" width="40" height="34" fill="#1d1d26"/>' +
      '<g fill="#8b6cff"><rect x="204" y="163" width="26" height="3" rx="1"/><rect x="204" y="169" width="32" height="3" rx="1" fill="#ff6cb5"/><rect x="204" y="175" width="20" height="3" rx="1" fill="#6ee7ff"/><rect x="204" y="181" width="28" height="3" rx="1"/></g><rect x="218" y="196" width="6" height="7" fill="#333"/>');
    s += W('tastatur', '<rect x="118" y="198" width="64" height="6" rx="2" fill="#1a1a22"/><rect x="120" y="199.5" width="60" height="3" rx="1" fill="url(#rgb)"/><ellipse cx="192" cy="201" rx="5" ry="3" fill="#1a1a22" stroke="' + led + '"/>');
    if (!has('studiomikro')) {
      s += W('mikro', '<rect x="72" y="200" width="14" height="3" rx="1" fill="#222"/><rect x="78" y="176" width="2" height="24" fill="#333"/><rect x="73" y="160" width="12" height="20" rx="6" fill="#3a3a44"/><path d="M75 166 h8 M75 170 h8 M75 174 h8" stroke="#222"/>');
    }
    s += W('studiomikro', '<rect x="48" y="196" width="6" height="8" fill="#222"/><path d="M51 196 L66 150 L96 140" stroke="#333" stroke-width="3" fill="none"/><circle cx="66" cy="150" r="2.5" fill="#555"/>' +
      '<rect x="92" y="128" width="12" height="24" rx="6" fill="#1b1b22" stroke="#555"/><circle cx="98" cy="140" r="9" fill="none" stroke="#555" stroke-dasharray="2 2"/>');
    s += W('headset', '<rect x="96" y="200" width="10" height="3" fill="#222"/><rect x="100" y="184" width="2" height="16" fill="#333"/><path d="M92 186 q9 -14 18 0" stroke="#2a2a33" stroke-width="3" fill="none"/>' +
      '<rect x="89" y="184" width="6" height="10" rx="2" fill="' + led + '"/><rect x="107" y="184" width="6" height="10" rx="2" fill="' + led + '"/>');
    s += W('lavalampe', '<path d="M248 203 h10 l-2 -6 h-6z" fill="#555"/><path d="M249 197 l2 -20 h4 l2 20z" fill="#ff6cb5" opacity=".8"/><circle cx="253" cy="186" r="2" fill="#ffd36b"/><circle cx="252" cy="193" r="1.5" fill="#ffd36b"/><path d="M251 177 h4 l-1 -3 h-2z" fill="#555"/>');
    s += W('mischpult', '<rect x="58" y="196" width="32" height="8" rx="1" fill="#2a2a33"/><g fill="#6ee7ff"><rect x="62" y="198" width="2" height="4"/><rect x="68" y="199" width="2" height="3"/></g><g fill="#ff6cb5"><rect x="74" y="198" width="2" height="4"/><rect x="80" y="199" width="2" height="3"/></g>');
    s += W('vr', '<rect x="176" y="194" width="20" height="9" rx="3" fill="#f2f2f4"/><rect x="178" y="196" width="16" height="5" rx="2" fill="#1a1a22"/><path d="M176 198 h-4 M196 198 h4" stroke="#999"/>');

    // Profi-Kamera auf Stativ (vorne links)
    s += W('kamera', '<path d="M62 360 L74 300 L86 360 M74 300 v60" stroke="#222" stroke-width="2.5" fill="none"/><rect x="60" y="282" width="30" height="18" rx="3" fill="#1b1b22"/>' +
      '<circle cx="90" cy="291" r="7" fill="#2a2a33" stroke="#555"/><circle cx="90" cy="291" r="3" fill="#4fb3d9"/><circle cx="65" cy="286" r="1.5" fill="#ff4d4d"/>');
    // Teppich
    s += W('teppich', '<ellipse cx="150" cy="335" rx="118" ry="26" fill="' + led + '" opacity=".35"/><ellipse cx="150" cy="335" rx="100" ry="20" fill="none" stroke="#fff" stroke-opacity=".15" stroke-dasharray="4 4"/>');
    // Sitzsack und Katze (vorne rechts)
    s += W('sitzsack', '<path d="M226 330 q-6 -40 30 -46 q36 4 36 46 q-30 12 -66 0z" fill="#ff6cb5"/><path d="M236 304 q18 -10 40 2" stroke="#fff" stroke-opacity=".25" fill="none" stroke-width="2"/>');
    s += W('katze', '<g transform="translate(' + (has('sitzsack') ? '258 296' : '255 330') + ')"><ellipse cx="0" cy="0" rx="14" ry="7" fill="#f0a05a"/><circle cx="12" cy="-3" r="6" fill="#f0a05a"/>' +
      '<path d="M8 -8 l2 -5 l3 4 M14 -8 l2 -5 l2 5" fill="#f0a05a"/><path d="M10 -3 q1 1 2 0 M14 -3 q1 1 2 0" stroke="#5a3a20" fill="none"/><path d="M-14 2 q-8 2 -4 -6" stroke="#f0a05a" stroke-width="3" fill="none"/>' +
      '<text x="18" y="-12" font-size="7" fill="#fff" opacity=".7">z</text></g>');
    // Riesenpokal
    s += W('pokal', '<path d="M30 384 h28 v8 a14 14 0 0 1 -28 0z" fill="#ffcf3f"/><path d="M30 388 h-6 a5 5 0 0 0 6 8 M58 388 h6 a5 5 0 0 1 -6 8" stroke="#ffcf3f" stroke-width="2" fill="none"/>' +
      '<rect x="40" y="404" width="8" height="6" fill="#ffcf3f"/><rect x="34" y="410" width="20" height="6" rx="1" fill="#b8902a"/><text x="44" y="397" text-anchor="middle" font-size="8" font-weight="900" fill="#b8902a">1</text>');

    // Stuhl (vorne Mitte)
    if (has('stuhl') || has('goldstuhl')) {
      const gold = has('goldstuhl');
      const c1 = gold ? '#ffcf3f' : '#1b1b22', c2 = gold ? '#b8902a' : led;
      const chairSvg = '<rect x="146" y="318" width="8" height="28" fill="#222"/>' +
        '<path d="M150 346 l-32 10 M150 346 l32 10 M150 346 l-14 14 M150 346 l14 14" stroke="#222" stroke-width="4"/>' +
        '<circle cx="118" cy="358" r="4" fill="#111"/><circle cx="182" cy="358" r="4" fill="#111"/><circle cx="136" cy="362" r="4" fill="#111"/><circle cx="164" cy="362" r="4" fill="#111"/>' +
        '<rect x="116" y="300" width="68" height="20" rx="8" fill="' + c1 + '"/>' +
        '<rect x="122" y="216" width="56" height="94" rx="16" fill="' + c1 + '"/><rect x="130" y="226" width="8" height="78" rx="4" fill="' + c2 + '"/><rect x="162" y="226" width="8" height="78" rx="4" fill="' + c2 + '"/>' +
        '<rect x="134" y="206" width="32" height="14" rx="6" fill="' + c1 + '"/>' +
        '<rect x="110" y="282" width="10" height="26" rx="3" fill="' + (gold ? '#b8902a' : '#2a2a33') + '"/><rect x="180" y="282" width="10" height="26" rx="3" fill="' + (gold ? '#b8902a' : '#2a2a33') + '"/>';
      PARTS[gold ? 'goldstuhl' : 'stuhl'] = chairSvg;
      s += '<g class="it' + (warn(gold ? 'goldstuhl' : 'stuhl') ? ' warn' : '') + '">' + chairSvg + '</g>';
      if (opt.avatar) {
        s += avatarSvg(opt.avatar, { headset: has('headset'), led });
        // Beine und Sitzkissen vorne
        s += '<rect x="124" y="300" width="24" height="20" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="300" width="24" height="20" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>' +
          '<rect x="116" y="312" width="68" height="10" rx="5" fill="' + c1 + '"/>';
      }
      s += W('krone', opt.avatar
        ? '<path d="M139 178 l3 -12 l5 7 l3 -10 l3 10 l5 -7 l3 12z" fill="#ffcf3f" stroke="#111" stroke-width="1.5"/><circle cx="150" cy="164" r="1.8" fill="#ff6cb5"/>'
        : '<path d="M136 206 l4 -14 l7 8 l3 -12 l3 12 l7 -8 l4 14z" fill="#ffcf3f" stroke="#b8902a"/><circle cx="150" cy="190" r="2" fill="#ff6cb5"/>');
    } else {
      // einfacher Hocker
      s += '<ellipse cx="150" cy="300" rx="26" ry="7" fill="#6b5442"/><rect x="128" y="300" width="4" height="40" fill="#4a3b30"/><rect x="168" y="300" width="4" height="40" fill="#4a3b30"/><rect x="148" y="304" width="4" height="34" fill="#4a3b30"/>';
      if (opt.avatar) {
        s += avatarSvg(opt.avatar, { headset: has('headset'), led, hocker: true });
        s += '<rect x="124" y="312" width="24" height="18" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="312" width="24" height="18" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>';
      }
      s += W('krone', '<path d="M136 296 l4 -14 l7 8 l3 -12 l3 12 l7 -8 l4 14z" fill="#ffcf3f" stroke="#b8902a"/>');
    }

    // Konfetti
    s += W('konfetti', Array.from({ length: 40 }, (_, i) => {
      const x = (i * 73) % 300, y = -60 + ((i * 131) % 400);
      const c = ['#ffd36b', '#ff6cb5', '#6ee7ff', '#a3ff8f', '#8b6cff'][i % 5];
      return '<rect x="' + x + '" y="' + y + '" width="4" height="2" fill="' + c + '" transform="rotate(' + (i * 37 % 180) + ' ' + x + ' ' + y + ')"/>';
    }).join(''));

    const defs = DEFS;
    // Raum um 110 nach unten schieben: oben Platz für Kopfzeile
    return '<svg class="kanal-scene" viewBox="0 0 300 617" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + defs +
      '<g transform="translate(0 110)">' + s + '</g></svg>';
  }


  // ---------------- Berechnung: Follower, Gegenstände ----------------
  // Follower wachsen mit dem Anteil grüner Rechnungen (gewichtet nach Stufe), logarithmisch:
  // Stufe 1 fertig ≈ 10K, Stufe 1+2 ≈ 100K, dazu Stufe 3 ≈ 1 Mio., alles grün = 10 Mio.
  const STUFEN_GEWICHT = { 1: 1, 2: 2, 3: 4, 4: 8 };

  function reiheGruen(settings, stats, stufe, reihe) {
    const facts = Facts.stufeFacts(settings, stufe).filter(k => Facts.parse(k).reihe === reihe);
    if (!facts.length) return false;
    return facts.every(k => Facts.status(stats[k], settings.ziel) === 'green');
  }

  function tagKey(d) { const x = new Date(d); return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(); }

  function wochenStart(d) {
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Montag
    return x;
  }

  // kanal: { got: [ids], hidden: [ids], led }
  function compute(settings, stats, sessions, kanal) {
    settings = Facts.withDefaults(settings);
    kanal = kanal || {};
    // Punkte aus grünen Rechnungen
    let score = 0, max = 0;
    for (const n of [1, 2, 3, 4]) {
      for (const k of Facts.stufeFacts(settings, n)) {
        max += STUFEN_GEWICHT[n];
        if (Facts.status(stats[k], settings.ziel) === 'green') score += STUFEN_GEWICHT[n];
      }
    }
    // Stützpunkte: Anteil der Punkte → log10(Follower)
    const tot = n => Facts.stufeFacts(settings, n).length * STUFEN_GEWICHT[n];
    const m1 = tot(1), m2 = m1 + tot(2), m3 = m2 + tot(3);
    const pts = [[0, 1.3], [m1 / (max || 1), 4], [m2 / (max || 1), 5], [m3 / (max || 1), 6], [1, 7]]
      .filter((x, i, a) => i === 0 || x[0] > a[i - 1][0]);
    const p = max ? score / max : 0;
    let lg = pts[pts.length - 1][1];
    for (let i = 1; i < pts.length; i++) {
      if (p <= pts[i][0]) {
        // Wurzel: am Anfang jeder Stufe wächst es schnell, das motiviert
        const t = Math.sqrt((p - pts[i - 1][0]) / ((pts[i][0] - pts[i - 1][0]) || 1));
        lg = pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1]);
        break;
      }
    }
    // Treue-Bonus: +2 % pro Übungstag in den letzten 30 Tagen (max. +30 %)
    const tage30 = new Set((sessions || []).filter(x => Date.now() - new Date(x.started_at) < 30 * 864e5).map(x => tagKey(x.started_at)));
    const bonus = Math.min(0.3, tage30.size * 0.02);
    const followers = Math.round(Math.pow(10, lg) * (1 + bonus));

    // Live-Tage diese Woche
    const ws = wochenStart(Date.now());
    const wocheTage = new Set((sessions || []).filter(x => new Date(x.started_at) >= ws).map(x => tagKey(x.started_at)));
    const heute = (sessions || []).some(x => tagKey(x.started_at) === tagKey(Date.now()));
    const letzte = (sessions || []).reduce((a, x) => Math.max(a, +new Date(x.started_at)), 0);

    // Gegenstände
    const got = new Set(kanal.got || []);
    const hidden = new Set(kanal.hidden || []);
    const status = {};   // id -> 'aktiv' | 'kaputt' | 'gesperrt'
    const neu = [];
    for (const it of ITEMS) {
      const gruen = reiheGruen(settings, stats, it.stufe, it.reihe);
      if (gruen && !got.has(it.id)) { got.add(it.id); neu.push(it.id); }
      status[it.id] = gruen ? 'aktiv' : got.has(it.id) ? 'kaputt' : 'gesperrt';
    }
    const owned = new Set(ITEMS.filter(it => got.has(it.id) && !hidden.has(it.id)).map(it => it.id));
    const warn = new Set(ITEMS.filter(it => status[it.id] === 'kaputt').map(it => it.id));
    const seed = Math.floor(Date.now() / 6e4);
    const viewers = followers < 10 ? Math.max(1, Math.round(followers / 3)) : Math.round(followers * 0.006 + (seed % 7));
    return {
      followers, viewers, titel: ruhm(followers).titel, owned, warn, status, neu, got: [...got],
      live: heute, wocheTage: wocheTage.size, tage30: tage30.size, letzte, score, max
    };
  }

  // ---------------- Chat ----------------
  const USERS = [
    ['zahlenfan_07', '#6ee7ff'], ['lena.rechnet', '#ff9ad5'], ['mo_math', '#ffd36b'], ['pixelpanda', '#a3ff8f'],
    ['nina_xo', '#ff9ad5'], ['gamer.joel', '#8be9ff'], ['einmaleins_queen', '#ffb86b'], ['luca.lvl99', '#c3b5ff'],
    ['sophie_streams', '#ff8fab'], ['timo.tv', '#9af7c4'], ['ari_rechnet', '#ffe08a'], ['kim.8x8', '#7dd3fc']
  ];
  const POSITIV = [
    'du schaffst das 💜', 'weiter so! 🔥', 'wir glauben an dich ✨', 'stark heute 💪', 'immer dranbleiben 🙌',
    'du wirst jeden Tag besser', 'ich bin dabei 👀', 'W stream 👑', 'gute Vibes hier 😌', 'GG 🎮',
    'mega Fortschritt', 'du rockst das 🤘', 'bin stolz auf dich 🥹', 'Kopfrechen-Profi incoming', 'let\'s goooo 🚀'
  ];
  const VERLUST = [
    'ich glaub an dich, komme später wieder 💜', 'brb, üb weiter 💪', 'das schaffst du wieder!', 'kurze Pause, bin bald zurück 👋',
    'nicht aufgeben, wir warten auf dich', 'alle vergessen mal was, weiter geht\'s 💜'
  ];

  function pick(arr, i) { return arr[Math.abs(i) % arr.length]; }

  function msg(text, i) {
    const u = pick(USERS, i);
    return { user: u[0], color: u[1], text };
  }

  // Nachrichten passend zu dem, was passiert ist (nach einer Runde)
  function recapChat(ev) {
    const out = [];
    let i = Math.floor(Math.random() * 100);
    if (ev.neuGruen && ev.neuGruen.length) out.push(msg(ev.neuGruen[0] + ' sitzt jetzt?! 🔥', i++));
    if (ev.neuGruen && ev.neuGruen.length > 2) out.push(msg(ev.neuGruen.length + ' neue grüne Rechnungen, krass', i++));
    if (ev.neueItems && ev.neueItems.length) out.push(msg('neues Setup-Teil: ' + ev.neueItems[0] + ' 😍', i++));
    if (ev.neuerTitel) out.push(msg('omg du bist jetzt ' + ev.neuerTitel + '!! 🎉', i++));
    if (ev.verloren && ev.verloren > 0) {
      out.push(msg(pick(VERLUST, i), i++));
      if (ev.verloren > 2) out.push(msg(pick(VERLUST, i + 3), i++));
    }
    if (ev.wocheTage >= 3) out.push(msg('schon der ' + ev.wocheTage + '. Live-Tag diese Woche 💪', i++));
    if (ev.richtig >= ev.aufgaben && ev.aufgaben >= 10) out.push(msg('alles richtig?! wie 😳', i++));
    while (out.length < 3) out.push(msg(pick(POSITIV, i * 7), i++));
    return out;
  }

  // Begrüssungs-Chat auf der Startseite
  function startChat(c) {
    let i = Math.floor(Math.random() * 100);
    const out = [];
    const tageWeg = c.letzte ? Math.floor((Date.now() - c.letzte) / 864e5) : null;
    if (c.letzte === 0) {
      out.push(msg('erster Stream?? 👀 bin dabei', i++), msg('du schaffst das 💜', i++), msg('los gehts 🚀', i++));
    } else if (tageWeg !== null && tageWeg >= 3) {
      out.push(msg('wann gehst du wieder live? 👀', i++), msg('vermisse deine Streams 🥹', i++));
    } else {
      out.push(msg(pick(POSITIV, i), i++), msg(pick(POSITIV, i + 5), i++));
    }
    if (c.warn && c.warn.size) out.push(msg('dein Setup braucht ein bisschen Liebe ⚠️ 💜', i++));
    return out;
  }

  function randomPositiv() { const i = Math.floor(Math.random() * 1000); return msg(pick(POSITIV, i), i + 1); }

  // ---------------- Symbolbild eines Gegenstands ----------------
  const ICON_CACHE = {};
  function itemIcon(id, opt) {
    opt = opt || {};
    const key = id + '|' + (opt.led || '') + '|' + (opt.name || '');
    if (ICON_CACHE[key]) return ICON_CACHE[key];
    const owned = new Set([id]);
    if (id === 'goldstuhl') owned.add('stuhl');
    scene(owned, { name: opt.name || 'MathStar', led: opt.led });
    const part = PARTS[id];
    if (!part) return '';
    if (id === 'loft') return (ICON_CACHE[key] = '<svg viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg">' + part + '</svg>');
    // Grösse im Browser messen
    const ns = 'http://www.w3.org/2000/svg';
    const tmp = document.createElementNS(ns, 'svg');
    tmp.setAttribute('width', '300'); tmp.setAttribute('height', '600');
    tmp.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
    tmp.innerHTML = DEFS + '<g>' + part + '</g>';
    document.body.appendChild(tmp);
    let bb = { x: 0, y: 0, width: 300, height: 300 };
    try { bb = tmp.querySelector('g').getBBox(); } catch (e) { /* ignorieren */ }
    tmp.remove();
    const pad = 4, size = Math.max(bb.width, bb.height) + pad * 2;
    const vx = bb.x + bb.width / 2 - size / 2, vy = bb.y + bb.height / 2 - size / 2;
    return (ICON_CACHE[key] = '<svg viewBox="' + vx + ' ' + vy + ' ' + size + ' ' + size + '" xmlns="http://www.w3.org/2000/svg">' + DEFS.replace(/id="/g, 'id="ic-' + id + '-').replace(/url\(#/g, 'url(#ic-' + id + '-') +
      part.replace(/url\(#/g, 'url(#ic-' + id + '-') + '</svg>');
  }

  // Nur Kopf (für kleine Profilbilder)
  function avatarHead(av) {
    return '<svg viewBox="126 160 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="126" y="160" width="48" height="48" fill="#2b2b33"/>' + avatarSvg(av, {}) + '</svg>';
  }

  // ---------------- Avatar-Vorschau ----------------
  function avatarPreview(av) {
    return '<svg viewBox="100 150 100 185" xmlns="http://www.w3.org/2000/svg" class="avatar-preview">' +
      '<rect x="100" y="150" width="100" height="185" fill="#2b2b33"/>' +
      '<rect x="122" y="196" width="56" height="110" rx="14" fill="#1b1b22"/>' +
      avatarSvg(av, {}) +
      '<rect x="124" y="300" width="24" height="20" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="300" width="24" height="20" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>' +
      '</svg>';
  }

  // ---------------- Handy ----------------
  // data: { nickname, followers, viewers, live, owned:Set, warn:Set, led, chat:[{user, text, color}] }
  function phone(container, data) {
    const r = ruhm(data.followers || 0);
    const name = kanalName(data.nickname);
    const chat = (data.chat || []).slice(-5);
    container.innerHTML =
      '<div class="phone">' +
        '<div class="phone-screen">' +
          scene(data.owned || new Set(), { name, followers: data.followers, led: data.led, warn: data.warn, avatar: data.avatar }) +
          '<div class="ph-status"><span>9:41</span><span class="ph-notch"></span><span>📶 🔋</span></div>' +
          '<div class="ph-head">' +
            '<div class="ph-avatar">' + (data.avatar ? avatarHead(data.avatar) : esc(name.slice(4, 5) || 'M')) + '</div>' +
            '<div class="ph-who"><b>@' + esc(name) + '</b><span>' + fmtFollower(data.followers || 0) + ' Follower</span></div>' +
            (data.live ? '<span class="ph-live">LIVE</span>' : '<span class="ph-off">OFFLINE</span>') +
            '<span class="ph-viewers">👁 ' + fmtFollower(data.viewers || 0) + '</span>' +
          '</div>' +
          '<div class="ph-title">' + esc(r.titel) + '</div>' +
          '<div class="ph-hearts" aria-hidden="true">' + (data.live ? '<span>💜</span><span>❤️</span><span>🔥</span><span>💜</span>' : '') + '</div>' +
          '<div class="ph-chat">' + chat.map(m =>
            '<div class="ph-msg"><b style="color:' + (m.color || '#c9bcff') + '">' + esc(m.user) + '</b> ' + esc(m.text) + '</div>').join('') +
          '</div>' +
          '<div class="ph-bar"><span class="ph-input">Nur Reaktionen 😊</span><button class="ph-react" data-r="❤️">❤️</button><button class="ph-react" data-r="🔥">🔥</button><button class="ph-react" data-r="👏">👏</button></div>' +
          '<div class="ph-fly"></div>' +
        '</div>' +
      '</div>';
    // Reaktionen fliegen lassen
    container.querySelectorAll('.ph-react').forEach(b => b.addEventListener('click', () => {
      const fly = container.querySelector('.ph-fly');
      for (let k = 0; k < 3; k++) {
        const e = document.createElement('span');
        e.textContent = b.dataset.r;
        e.style.right = (14 + Math.random() * 30) + 'px';
        e.style.animationDelay = (k * 0.15) + 's';
        fly.appendChild(e);
        setTimeout(() => e.remove(), 2200);
      }
    }));
  }

  // Neue Chat-Nachricht unten anfügen (mit Animation)
  function pushChat(container, m) {
    const chat = container.querySelector('.ph-chat');
    if (!chat) return;
    const d = document.createElement('div');
    d.className = 'ph-msg new';
    d.innerHTML = '<b style="color:' + (m.color || '#c9bcff') + '">' + esc(m.user) + '</b> ' + esc(m.text);
    chat.appendChild(d);
    while (chat.children.length > 5) chat.removeChild(chat.firstChild);
  }

  window.Kanal = { avatarHead, itemIcon, compute, reiheGruen, recapChat, startChat, randomPositiv, pushChat, avatarPreview, tone, ITEMS, RUHM, AVATAR_OPTIONEN, AVATAR_NAMEN, DEFAULT_AVATAR, ruhm, fmtFollower, kanalName, avatarSvg, scene, phone };
})();
