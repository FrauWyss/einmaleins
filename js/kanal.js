// «Dein Kanal»: Handy mit Stream-Setup, Followern und positivem Chat
// Jede komplett grüne Gruppe (beim 1⋅1 eine Reihe) gibt einen Upgrade-Punkt.
(function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- Upgrades ----------------
  // Zwei Bereiche: «setup» (im Stream-Zimmer sichtbar) und «layout» (beim Online-Üben).
  // Jede Kategorie hat Stufen, die man nacheinander mit Upgrade-Punkten kauft.
  // kumulativ: true = höhere Stufen behalten die Gegenstände der tieferen (z. B. Wanddeko).
  const KOSTEN = [1, 1, 2, 2, 3];
  const UPGRADES = [
    { id: 'mikro', bereich: 'setup', icon: '🎙️', name: 'Mikrofon und Audio', stufen: [
      { name: 'Headset', ids: ['headset'] },
      { name: 'Tisch-Mikro', ids: ['headset', 'mikro'] },
      { name: 'Studio-Mikro am Schwenkarm', ids: ['headset', 'studiomikro'] },
      { name: 'Mischpult', ids: ['headset', 'studiomikro', 'mischpult'] }] },
    { id: 'bildschirme', bereich: 'setup', icon: '🖥️', name: 'Bildschirme', stufen: [
      { name: 'Laptop', ids: ['laptop'] },
      { name: 'Bildschirm mit Webcam', ids: ['monitor', 'webcam'] },
      { name: 'Zweiter Bildschirm', ids: ['monitor', 'webcam', 'monitor2'] },
      { name: 'Ultrawide-Bildschirm', ids: ['ultrawide', 'webcam', 'monitor2'] },
      { name: 'Gaming-PC und Profi-Kamera', ids: ['ultrawide', 'webcam', 'monitor2', 'pc', 'kamera'] }] },
    { id: 'licht', bereich: 'setup', icon: '💡', name: 'Beleuchtung', kumulativ: true, stufen: [
      { name: 'Schreibtischlampe', ids: ['schreibtischlampe'] },
      { name: 'Ringlicht', ids: ['ringlicht'] },
      { name: 'LED-Streifen', ids: ['led'] },
      { name: 'Studio-Leuchten', ids: ['studiolicht'] },
      { name: 'Neon-Schild mit Kanalname', ids: ['neon'] }] },
    { id: 'moebel', bereich: 'setup', icon: '🪑', name: 'Tisch und Stuhl', stufen: [
      { name: 'Bürostuhl', ids: ['buerostuhl'] },
      { name: 'Gaming-Stuhl', ids: ['stuhl'] },
      { name: 'Gaming-Tisch mit RGB', ids: ['stuhl', 'rgbtisch', 'kuehlschrank'] },
      { name: 'Goldener Thron', ids: ['goldstuhl', 'krone', 'rgbtisch', 'kuehlschrank'] }] },
    { id: 'tastatur', bereich: 'setup', icon: '⌨️', name: 'Tastatur und Maus', stufen: [
      { name: 'Tastatur und Maus', ids: ['tastatur_einfach'] },
      { name: 'Gaming-Tastatur', ids: ['tastatur_gaming'] },
      { name: 'RGB-Tastatur mit Mauspad', ids: ['tastatur'] }] },
    { id: 'wand', bereich: 'setup', icon: '🖼️', name: 'Wanddeko', kumulativ: true, stufen: [
      { name: 'Poster', ids: ['poster'] },
      { name: 'Regal mit Figuren', ids: ['regal', 'pluesch'] },
      { name: 'Akustik-Paneele', ids: ['paneele'] },
      { name: 'Fan-Art, Pokale und Merch', ids: ['fanart', 'pokale', 'merch'] }] },
    { id: 'gemuetlich', bereich: 'setup', icon: '🪴', name: 'Gemütlich', kumulativ: true, stufen: [
      { name: 'Pflanze', ids: ['pflanze'] },
      { name: 'Sitzsack und Teppich', ids: ['sitzsack', 'teppich'] },
      { name: 'Katze', ids: ['katze'] },
      { name: 'Lichterkette und Discokugel', ids: ['lichterkette', 'disco'] }] },
    { id: 'raum', bereich: 'setup', icon: '🏙️', name: 'Raum', kosten: [2, 4], stufen: [
      { name: 'Fenster mit Skyline', ids: ['fenster'] },
      { name: 'Loft mit Drohne', ids: ['loft', 'drohne'] }] },
    { id: 'gaming', bereich: 'setup', icon: '🕹️', name: 'Gaming-Ecke', kumulativ: true, kosten: [2, 3], stufen: [
      { name: 'Konsole mit Controller', ids: ['konsole'] },
      { name: 'Arcade-Automat', ids: ['arcade'] }] },
    { id: 'tiere', bereich: 'setup', icon: '🐶', name: 'Haustiere', kumulativ: true, kosten: [2, 3], stufen: [
      { name: 'Aquarium', ids: ['aquarium'] },
      { name: 'Hund', ids: ['hund'] }] },
    // Avatar (Kleidung, Accessoires, Frisuren)
    { id: 'outfit', bereich: 'avatar', icon: '👕', name: 'Outfit', stufen: [
      { name: 'Trikot', ids: ['outfit_trikot'] },
      { name: 'Jeansjacke', ids: ['outfit_jeans'] },
      { name: 'Bomberjacke', ids: ['outfit_bomber'] },
      { name: 'Glitzerjacke', ids: ['outfit_glitzer'] }] },
    { id: 'accessoires', bereich: 'avatar', icon: '🕶️', name: 'Accessoires', kumulativ: true, stufen: [
      { name: 'Goldkette', ids: ['kette'] },
      { name: 'Smartwatch', ids: ['uhr'] },
      { name: 'Sonnenbrille', ids: ['sonnenbrille'] },
      { name: 'Kopfhörer um den Hals', ids: ['kopfhoerer'] }] },
    { id: 'frisuren', bereich: 'avatar', icon: '💇', name: 'Neue Frisuren', freischalten: true, stufen: [
      { name: 'Undercut', frisur: 'undercut' },
      { name: 'Zöpfe', frisur: 'braids' },
      { name: 'Afro', frisur: 'afro' },
      { name: 'Pferdeschwanz', frisur: 'pferdeschwanz' }] },
    { id: 'haarfarben', bereich: 'avatar', icon: '🎨', name: 'Neue Haarfarben', freischalten: true, kosten: [1, 2], stufen: [
      { name: 'Neon-Pink und Neon-Grün', farben: ['#ff3fa4', '#39ff88'] },
      { name: 'Silber und Platin', farben: ['#c7ccd6', '#f3efe0'] }] },
    // Mein Layout (beim Online-Üben)
    { id: 'tasten', bereich: 'layout', icon: '🔢', name: 'Tasten', stufen: [
      { name: 'Farbige Tasten', v: 'farbig' }, { name: 'Neon-Tasten', v: 'neon' }, { name: 'Glas-Tasten', v: 'glas' }] },
    { id: 'hintergrund', bereich: 'layout', icon: '🌌', name: 'Hintergrund', stufen: [
      { name: 'Farbverlauf', v: 'verlauf' }, { name: 'Nachthimmel', v: 'nacht' }, { name: 'Synthwave', v: 'synthwave' }] },
    { id: 'zeitbalken', bereich: 'layout', icon: '⏱️', name: 'Zeitbalken', stufen: [
      { name: 'Regenbogen', v: 'regenbogen' }, { name: 'Feuer', v: 'feuer' }, { name: 'Laser', v: 'laser' }] },
    { id: 'treffer', bereich: 'layout', icon: '✨', name: 'Treffer-Effekt', stufen: [
      { name: 'Aufleuchten', v: 'leuchten' }, { name: 'Funken', v: 'funken' }, { name: 'Konfetti', v: 'konfetti' }] },
    { id: 'facecam', bereich: 'layout', icon: '📷', name: 'Facecam', kosten: [2], stufen: [
      { name: 'Facecam mit deinem Avatar', v: 'an' }] },
    { id: 'livechat', bereich: 'layout', icon: '💬', name: 'Live-Chat beim Üben', kosten: [2], stufen: [
      { name: 'Live-Chat und Follower-Zähler', v: 'an' }] },
    // Kanal-Extras
    { id: 'verifiziert', bereich: 'kanal', icon: '✔️', name: 'Verifiziert-Haken', kosten: [3], stufen: [
      { name: 'Haken neben deinem Kanalnamen', ids: ['verifiziert'] }] },
    { id: 'banner', bereich: 'kanal', icon: '🏷️', name: 'Kanal-Banner', kosten: [2], stufen: [
      { name: 'Banner in deiner LED-Farbe', ids: ['banner'] }] },
    { id: 'animation', bereich: 'kanal', icon: '💃', name: 'Avatar-Animation', kosten: [2, 3], stufen: [
      { name: 'Wippt im Takt', ids: ['anim_wippen'] },
      { name: 'Tanzt', ids: ['anim_tanzen'] }] },
    { id: 'rahmen', bereich: 'kanal', icon: '🖼️', name: 'Leuchtrahmen auf der Stream-Wand', kosten: [2], stufen: [
      { name: 'Rahmen in deiner LED-Farbe', ids: ['rahmen'] }] },
    // Prestige: teure Ziele für alle, die schon viel haben
    { id: 'prestige', bereich: 'kanal', prestige: true, icon: '🏆', name: 'Prestige', kumulativ: true, kosten: [6, 8, 10, 12], stufen: [
      { name: 'Goldener Handy-Rahmen', ids: ['goldrahmen'] },
      { name: 'Math-Award-Pokal', ids: ['award'] },
      { name: 'Diamant-Stern an der Wand', ids: ['diamantstern'] },
      { name: 'Feuerwerk im Stream', ids: ['feuerwerk'] }] }
  ];
  const UPG = {};
  UPGRADES.forEach(u => { UPG[u.id] = u; });
  function kosten(u, stufe) { return (u.kosten || KOSTEN)[stufe - 1] || 3; }

  // Für Symbolbilder im Shop: welche Szene-Teile kommen mit dieser Stufe neu dazu?
  function neueIds(u, stufe) {
    const st = u.stufen[stufe - 1];
    if (!st || !st.ids) return [];
    if (u.kumulativ || stufe === 1) return st.ids;
    const vorher = new Set(u.stufen[stufe - 2].ids);
    const neu = st.ids.filter(x => !vorher.has(x));
    return neu.length ? neu : st.ids;
  }

  // ---------------- Ruhm ----------------
  // Jeder neue Titel gibt +1 ⭐. Plaketten hängen im Stream-Zimmer.
  const RUHM = [
    { ab: 0, titel: 'Newcomer' },
    { ab: 1000, titel: 'Aufsteiger:in' },
    { ab: 5000, titel: 'Trendsetter:in' },
    { ab: 10000, titel: 'Creator', plakette: 'bronze' },
    { ab: 50000, titel: 'Influencer:in' },
    { ab: 100000, titel: 'Partner', plakette: 'silber' },
    { ab: 500000, titel: 'Top-Creator' },
    { ab: 1000000, titel: 'Star', plakette: 'gold' },
    { ab: 3000000, titel: 'Superstar' },
    { ab: 10000000, titel: 'Legende', plakette: 'diamant' },
    { ab: 30000000, titel: 'Ikone', plakette: 'rubin' },
    { ab: 100000000, titel: 'Hall of Fame', plakette: 'platin' },
    { ab: 1000000000, titel: 'GOAT', plakette: 'regenbogen' }
  ];

  function ruhm(followers) {
    let r = RUHM[0];
    for (const x of RUHM) if (followers >= x.ab) r = x;
    return r;
  }
  // Höchste erreichte Plakette (auch wenn der aktuelle Titel selbst keine hat)
  function plaketteBis(followers) {
    let p = null;
    for (const x of RUHM) if (followers >= x.ab && x.plakette) p = x.plakette;
    return p;
  }

  function fmtFollower(n) {
    n = Math.max(0, Math.round(n));
    if (n >= 1e9) return (Math.floor(n / 1e8) / 10).toString().replace('.', ',') + ' Mrd.';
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
  const AVATAR_NAMEN = { fade: 'Fade', scheitel: 'Mittelscheitel', lang: 'Lang', locken: 'Locken', bun: 'Messy Bun', cap: 'Cap',
    undercut: 'Undercut', braids: 'Zöpfe', afro: 'Afro', pferdeschwanz: 'Pferdeschwanz' };
  const OUTFIT_FARBE = { trikot: '#f2f2f2', jeans: '#4a6fa5', bomber: '#3f4a36', glitzer: '#d9b04a' };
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
    const own = opt.owned || new Set();
    const outfit = ['glitzer', 'bomber', 'jeans', 'trikot'].find(o => own.has('outfit_' + o)) || null;
    const sk = av.haut, skS = tone(sk, -0.22), hd = outfit ? OUTFIT_FARBE[outfit] : av.farbe, hdS = tone(hd, -0.28), hdH = tone(hd, 0.18);
    const hr = av.haar, hrS = tone(hr, -0.3), hrH = tone(hr, 0.28);
    let s = '<g transform="translate(0 ' + dy + ')">';

    // lange Haare hinten
    if (av.frisur === 'lang') s += '<path d="M135 200 q-6 34 -2 52 l34 0 q4 -18 -2 -52z" fill="' + hrS + '" ' + L + '/>';
    if (av.frisur === 'afro') s += '<circle cx="150" cy="188" r="29" fill="' + hr + '" ' + L + '/><path d="M132 176 q4 -6 9 -8 M160 170 q6 2 9 8 M128 196 q-1 6 1 10" stroke="' + hrH + '" stroke-width="1.6" fill="none"/>';
    if (av.frisur === 'pferdeschwanz') s += '<path d="M158 180 q22 4 19 32 q-2 14 -9 22 q3 -20 -6 -34z" fill="' + hr + '" ' + L + '/>';

    // Oberkörper (Hoodie) mit Schattenseite
    s += '<path d="M114 304 q-4 -46 8 -62 q10 -8 28 -10 q18 2 28 10 q12 16 8 62z" fill="' + hd + '" ' + L + '/>';
    s += '<path d="M150 232 q18 2 28 10 q12 16 8 62 h-22 q6 -40 -14 -72z" fill="' + hdS + '"/>';
    // Kapuze um den Hals
    if (!outfit) s += '<path d="M134 236 q16 16 32 0 q-2 -8 -16 -9 q-14 1 -16 9z" fill="' + hdS + '" ' + L + '/>';
    // Hals mit Schatten
    s += '<path d="M143 218 h14 v16 q-7 5 -14 0z" fill="' + sk + '" ' + L + '/><path d="M143 222 q7 6 14 0 v4 q-7 5 -14 0z" fill="' + skS + '"/>';
    // Bändel
    if (!outfit) s += '<path d="M145 240 v16 M155 240 v14" stroke="#f4f4f4" stroke-width="2"/><circle cx="145" cy="257" r="1.6" fill="#f4f4f4"/><circle cx="155" cy="255" r="1.6" fill="#f4f4f4"/>';
    // Glanzkante
    s += '<path d="M124 252 q-4 20 -3 44" stroke="' + hdH + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    // Outfits (aus dem Avatar-Shop)
    const af = av.farbe;
    if (outfit === 'trikot') {
      s += '<path d="M141 233 l9 11 l9 -11" stroke="' + af + '" stroke-width="3" fill="none"/>' +
        '<path d="M127 244 v58 M173 244 v58" stroke="' + af + '" stroke-width="3"/>' +
        '<text x="150" y="276" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="18" fill="' + af + '" stroke="#111" stroke-width="1">7</text>';
    } else if (outfit === 'jeans') {
      s += '<path d="M143 236 L141 304 H159 L157 236 Z" fill="' + af + '" stroke="#111" stroke-width="1.5"/>' +
        '<path d="M143 236 l-6 16 l7 -3z M157 236 l6 16 l-7 -3z" fill="' + tone(hd, 0.2) + '" stroke="#111" stroke-width="1.2"/>' +
        '<rect x="127" y="258" width="11" height="9" rx="1" fill="none" stroke="#f2c46d" stroke-width="1" stroke-dasharray="2 1.5"/>' +
        '<rect x="162" y="258" width="11" height="9" rx="1" fill="none" stroke="#f2c46d" stroke-width="1" stroke-dasharray="2 1.5"/>';
    } else if (outfit === 'bomber') {
      s += '<path d="M138 235 q12 9 24 0" stroke="#1d1d1d" stroke-width="5" fill="none"/>' +
        '<path d="M150 240 v62" stroke="#c9ccd6" stroke-width="1.6"/><path d="M147 246 h6" stroke="#c9ccd6" stroke-width="2"/>' +
        '<path d="M116 300 h68" stroke="#1d1d1d" stroke-width="4"/><circle cx="128" cy="262" r="4" fill="' + af + '" stroke="#111" stroke-width="1"/>';
    } else if (outfit === 'glitzer') {
      const st4 = (x, y, r) => '<path d="M' + x + ' ' + (y - r) + ' L' + (x + r / 3) + ' ' + (y - r / 3) + ' L' + (x + r) + ' ' + y + ' L' + (x + r / 3) + ' ' + (y + r / 3) + ' L' + x + ' ' + (y + r) + ' L' + (x - r / 3) + ' ' + (y + r / 3) + ' L' + (x - r) + ' ' + y + ' L' + (x - r / 3) + ' ' + (y - r / 3) + 'Z" fill="#fff"/>';
      s += '<path d="M141 234 l9 9 l9 -9" stroke="' + tone(hd, -0.4) + '" stroke-width="2" fill="none"/>' +
        st4(136, 256, 3.5) + st4(160, 266, 4) + st4(146, 284, 3) + st4(170, 248, 2.5) + st4(130, 276, 2.5);
    }
    if (own.has('kette')) s += '<path d="M141 232 q9 13 18 0" stroke="#ffcf3f" stroke-width="1.8" fill="none"/><circle cx="150" cy="245" r="2.6" fill="#ffcf3f" stroke="#8a6a1c" stroke-width=".8"/>';
    if (own.has('kopfhoerer')) s += '<path d="M136 238 q14 14 28 0" stroke="#2f2f38" stroke-width="3" fill="none"/>' +
      '<ellipse cx="136" cy="239" rx="4.5" ry="5.5" fill="#2f2f38" ' + L + '/><ellipse cx="164" cy="239" rx="4.5" ry="5.5" fill="#2f2f38" ' + L + '/>' +
      '<path d="M134.5 237 v4 M165.5 237 v4" stroke="' + (opt.led || '#8b6cff') + '" stroke-width="1.6"/>';
    // Arme, angewinkelt zum Gamepad
    s += '<path d="M122 246 q-14 18 -10 40 q2 8 14 6 l18 -4" fill="none" stroke="#111" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M122 246 q-14 18 -10 40 q2 8 14 6 l18 -4" fill="none" stroke="' + hd + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="M178 246 q14 18 10 40 q-2 8 -14 6 l-18 -4" fill="none" stroke="#111" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M178 246 q14 18 10 40 q-2 8 -14 6 l-18 -4" fill="none" stroke="' + hdS + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
    // Gamepad mit Händen
    s += '<path d="M134 282 q16 -6 32 0 q8 2 7 10 q-1 8 -8 6 l-6 -4 h-18 l-6 4 q-7 2 -8 -6 q-1 -8 7 -10z" fill="#1d1d24" ' + L + '/>' +
      '<circle cx="142" cy="287" r="1.8" fill="#6ee7ff"/><circle cx="160" cy="286" r="1.4" fill="#ff6cb5"/><circle cx="163" cy="289" r="1.4" fill="#ffd36b"/>';
    s += '<ellipse cx="133" cy="290" rx="6" ry="5" fill="' + sk + '" ' + L + '/><ellipse cx="167" cy="290" rx="6" ry="5" fill="' + skS + '" ' + L + '/>';
    if (own.has('uhr')) s += '<rect x="122" y="285" width="7" height="8" rx="2" fill="#1b1b22" stroke="#111" stroke-width="1"/><rect x="123.5" y="286.5" width="4" height="5" rx="1" fill="#6ee7ff"/>';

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
    if (own.has('sonnenbrille')) {
      s += '<path d="M138 197 h11 v4 q0 4 -5 4 q-6 0 -6 -4z M151 197 h11 v4 q0 4 -6 4 q-5 0 -5 -4z" fill="#111" stroke="#111" stroke-width="1.4"/><path d="M149 198 h2" stroke="#111" stroke-width="1.6"/>' +
        '<path d="M140 199 l3 -1 M153 199 l3 -1" stroke="#fff" stroke-width="1" opacity=".7"/>';
    } else if (av.brille) {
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
    } else if (av.frisur === 'undercut') {
      s += '<path d="M136 197 q-1 -6 1 -11 h3 q-2 6 -2 11z M164 197 q1 -6 -1 -11 h-3 q2 6 2 11z" fill="' + hrS + '"/>' +
        '<path d="M137 188 q-3 -15 13 -16 q15 0 15 12 q-6 -3 -11 1 q-9 -5 -17 3z" fill="' + hr + '" ' + L + '/>' +
        '<path d="M143 178 q8 -4 16 0" stroke="' + hrH + '" stroke-width="1.6" fill="none"/>';
    } else if (av.frisur === 'braids') {
      s += '<path d="M135 200 q-2 -24 15 -24 q17 0 15 24 q-4 -12 -15 -14 q-11 2 -15 14z" fill="' + hr + '" ' + L + '/><path d="M150 176 v10" stroke="#111" stroke-width="1.3"/>';
      [136, 164].forEach(x => {
        for (let y = 206; y <= 250; y += 7) s += '<ellipse cx="' + x + '" cy="' + y + '" rx="3.6" ry="4.2" fill="' + hr + '" stroke="#111" stroke-width="1"/>';
        s += '<rect x="' + (x - 2.5) + '" y="254" width="5" height="3" rx="1" fill="' + av.farbe + '" stroke="#111" stroke-width=".8"/>';
      });
    } else if (av.frisur === 'afro') {
      s += '<path d="M136 197 q-2 -21 14 -21 q16 0 14 21 q-4 -10 -14 -11 q-10 1 -14 11z" fill="' + hr + '" ' + L + '/>' +
        '<path d="M142 184 q2 -3 5 -2 M153 183 q3 -2 5 1" stroke="' + hrH + '" stroke-width="1.3" fill="none"/>';
    } else if (av.frisur === 'pferdeschwanz') {
      s += '<path d="M135 198 q-2 -22 15 -22 q17 0 15 22 q-3 -9 -6 -12 q-9 -4 -18 0 q-3 3 -6 12z" fill="' + hr + '" ' + L + '/>' +
        '<path d="M142 182 q8 -4 16 0" stroke="' + hrH + '" stroke-width="1.5" fill="none"/><circle cx="162" cy="184" r="2.6" fill="' + av.farbe + '" stroke="#111" stroke-width="1"/>';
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
    const anim = own.has('anim_tanzen') ? ' anim-tanzen' : own.has('anim_wippen') ? ' anim-wippen' : '';
    return '<g class="avatar' + (opt.noAnim ? '' : anim) + '">' + s + '</g>';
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
    const pl = ['bronze', 'silber', 'gold', 'diamant', 'rubin', 'platin', 'regenbogen'];
    const plFarbe = { bronze: '#c98a4b', silber: '#d8dde6', gold: '#ffcf3f', diamant: '#8ff3ff', rubin: '#ff4d6d', platin: '#e9e6ff', regenbogen: 'url(#rgb)' };
    const reached = pl.slice(0, Math.max(0, pl.indexOf(plaketteBis(opt.followers || 0)) + 1));
    reached.forEach((p, i) => {
      const x = Math.round(150 - reached.length * 11) + i * 22;
      // Plakette: Rahmen mit Stern
      const cx = x + 9, cy = 65;
      const star = Array.from({ length: 10 }, (_, k) => {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 2.6 : 6;
        return (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
      }).join(' L ');
      s += '<g><rect x="' + x + '" y="54" width="18" height="22" rx="2" fill="#1b1b1f" stroke="' + plFarbe[p] + '" stroke-width="1.5"/>' +
        '<path d="M ' + star + ' Z" fill="' + plFarbe[p] + '"/></g>';
    });

    // Prestige: Diamant-Stern (oben links) und Feuerwerk
    s += W('diamantstern', (function () {
      const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 5.5 : 13; return (78 + rr * Math.cos(a)).toFixed(1) + ' ' + (30 + rr * Math.sin(a)).toFixed(1); }).join(' L ');
      return '<circle cx="78" cy="30" r="16" fill="#8ff3ff" opacity=".25" filter="url(#glow)"/><path d="M ' + pts + ' Z" fill="#8ff3ff" stroke="#fff" stroke-width="1.5"/>' +
        '<path d="M73 24 l4 -4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>';
    })());
    s += W('feuerwerk', [[42, 6, '#ffd36b'], [262, 0, '#ff6cb5'], [215, -36, '#6ee7ff']].map(([x, y, c], i) =>
      '<g class="fw" style="animation-delay:' + (i * 0.7) + 's">' + Array.from({ length: 10 }, (_, k) => {
        const a = k * Math.PI / 5;
        return '<line x1="' + (x + 4 * Math.cos(a)).toFixed(1) + '" y1="' + (y + 4 * Math.sin(a)).toFixed(1) + '" x2="' + (x + 13 * Math.cos(a)).toFixed(1) + '" y2="' + (y + 13 * Math.sin(a)).toFixed(1) + '" stroke="' + c + '" stroke-width="2" stroke-linecap="round"/>';
      }).join('') + '<circle cx="' + x + '" cy="' + y + '" r="2" fill="#fff"/></g>').join(''));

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
    // Aquarium (unter dem Tisch ganz rechts)
    s += W('aquarium', '<rect x="268" y="224" width="28" height="26" rx="2" fill="#4fb3d9" fill-opacity=".55" stroke="#9fd8ee" stroke-width="1.5"/><rect x="267" y="250" width="30" height="5" fill="#222"/>' +
      '<path d="M270 248 q3 -8 1 -14 M292 248 q-2 -6 0 -12" stroke="#3fae6a" stroke-width="2" fill="none"/>' +
      '<path d="M274 236 l5 -3 v6z" fill="#ff9a3c"/><circle cx="281" cy="236" r="2.6" fill="#ff9a3c"/><path d="M285 243 l4 -2.5 v5z" fill="#ffd36b"/><circle cx="290.5" cy="243" r="2" fill="#ffd36b"/>' +
      '<circle cx="283" cy="229" r="1" fill="#fff" opacity=".7"/><circle cx="285" cy="226" r=".8" fill="#fff" opacity=".6"/>');

    // Schreibtisch (immer da), breiter, damit rechts neben dem Avatar alles Platz hat
    const rgbTisch = has('rgbtisch');
    s += '<g class="desk"><rect x="40" y="212" width="6" height="50" fill="#3e3025"/><rect x="284" y="212" width="6" height="50" fill="#3e3025"/>' +
      '<rect x="30" y="203" width="268" height="10" rx="2" fill="' + (rgbTisch ? '#1d1d24' : '#5a4636') + '"/></g>';
    if (rgbTisch) s += W('rgbtisch', '<rect x="30" y="211" width="268" height="3" rx="1" fill="url(#rgb)"/><rect x="30" y="209" width="268" height="8" fill="url(#rgb)" opacity=".35" filter="url(#glow)"/>');
    if (has('led')) s += '<rect x="35" y="214" width="258" height="2" fill="' + led + '" opacity=".9"/>';
    // Unter dem Tisch: PC und Mini-Kühlschrank (rechts, nicht vom Stuhl verdeckt)
    s += W('pc', '<rect x="196" y="214" width="30" height="46" rx="3" fill="#15151b"/><rect x="200" y="218" width="18" height="38" rx="2" fill="' + led + '" opacity=".35"/>' +
      '<circle cx="209" cy="228" r="6" fill="none" stroke="#6ee7ff" stroke-width="2"/><circle cx="209" cy="246" r="6" fill="none" stroke="#ff6cb5" stroke-width="2"/>');
    s += W('kuehlschrank', '<rect x="236" y="222" width="30" height="34" rx="3" fill="#e9e6e0"/><rect x="236" y="232" width="30" height="1.5" fill="#bbb"/><rect x="260" y="236" width="2" height="8" fill="#999"/><circle cx="251" cy="227" r="2.5" fill="#ff6cb5"/>');

    // Auf dem Tisch (Mitte bei x=178, rechts vom Avatar)
    const bild = has('ultrawide') ? 'ultrawide' : has('monitor') ? 'monitor' : has('laptop') ? 'laptop' : null;
    if (!bild) {
      // Newcomer: Handy auf Bücherstapel
      s += '<g transform="translate(28 0)"><rect x="128" y="195" width="44" height="8" rx="1" fill="#c0504d"/><rect x="131" y="187" width="38" height="8" rx="1" fill="#4f81bd"/><rect x="129" y="180" width="41" height="7" rx="1" fill="#9bbb59"/>' +
        '<rect x="141" y="146" width="18" height="34" rx="3" fill="#111" stroke="#555"/><rect x="143" y="150" width="14" height="26" rx="1" fill="#2a2a3a"/><circle cx="150" cy="148" r="1" fill="#6ee7ff"/></g>';
    }
    s += W('laptop', '<path d="M156 170 h44 a2 2 0 0 1 2 2 v26 h-48 v-26 a2 2 0 0 1 2 -2z" fill="#2a2a33"/><rect x="157" y="172" width="42" height="24" fill="url(#screen)"/>' +
      '<path d="M146 198 h66 l-4 6 h-58z" fill="#c9ccd6"/><rect x="170" y="199" width="18" height="2" rx="1" fill="#9aa0ad"/>');
    if (has('ultrawide')) {
      s += W('ultrawide', '<rect x="124" y="140" width="112" height="56" rx="3" fill="#0b0b10" stroke="#555"/><rect x="127" y="143" width="106" height="50" fill="url(#screen)"/>' +
        '<path d="M127 180 l18 -14 l14 10 l20 -18 l18 12 l20 -6 l16 8 v21 h-106z" fill="#000" opacity=".25"/><rect x="176" y="196" width="10" height="7" fill="#333"/>');
    } else {
      s += W('monitor', '<rect x="138" y="146" width="80" height="52" rx="3" fill="#0b0b10" stroke="#555"/><rect x="141" y="149" width="74" height="46" fill="url(#screen)"/>' +
        '<path d="M141 182 l16 -12 l14 9 l18 -16 l26 18 v14 h-74z" fill="#000" opacity=".25"/><rect x="174" y="198" width="8" height="5" fill="#333"/>');
    }
    const camY = has('ultrawide') ? 134 : 140;
    s += W('webcam', '<rect x="169" y="' + camY + '" width="18" height="7" rx="3" fill="#222"/><circle cx="178" cy="' + (camY + 3.5) + '" r="2" fill="#4fb3d9"/><circle cx="184" cy="' + (camY + 3.5) + '" r="1" fill="#ff4d4d"/>');
    const m2 = has('ultrawide') ? 40 : 28;
    s += W('monitor2', '<g transform="translate(' + m2 + ' 0)"><rect x="198" y="156" width="46" height="40" rx="3" fill="#0b0b10" stroke="#555"/><rect x="201" y="159" width="40" height="34" fill="#1d1d26"/>' +
      '<g fill="#8b6cff"><rect x="204" y="163" width="26" height="3" rx="1"/><rect x="204" y="169" width="32" height="3" rx="1" fill="#ff6cb5"/><rect x="204" y="175" width="20" height="3" rx="1" fill="#6ee7ff"/><rect x="204" y="181" width="28" height="3" rx="1"/></g><rect x="218" y="196" width="6" height="7" fill="#333"/></g>');
    // Tastaturen (gross und vorne an der Tischkante, gut sichtbar)
    const keys = (x0, y0, w, cols, col) => {
      let k = '';
      for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) k += '<rect x="' + (x0 + 2 + c * (w - 4) / cols) + '" y="' + (y0 + 1.6 + r * 3) + '" width="' + ((w - 4) / cols - 1) + '" height="2.2" rx=".4" fill="' + (typeof col === 'function' ? col(r, c) : col) + '"/>';
      return k;
    };
    s += W('tastatur_einfach', '<rect x="140" y="199" width="72" height="8" rx="2" fill="#e4e5ea"/>' + keys(140, 199, 72, 14, '#ffffff') +
      '<ellipse cx="224" cy="203" rx="5" ry="3.5" fill="#e4e5ea"/>');
    s += W('tastatur_gaming', '<rect x="140" y="199" width="72" height="8" rx="2" fill="#1a1a22"/>' + keys(140, 199, 72, 14, (r, c) => (c >= 2 && c <= 4) ? led : '#3a3a46') +
      '<path d="M218 203 q0 -5 6 -5 q6 0 6 5 q0 4 -6 4 q-6 0 -6 -4z" fill="#1a1a22"/><rect x="223" y="199" width="2" height="3" fill="' + led + '"/>');
    s += W('tastatur', '<rect x="132" y="205" width="104" height="4" rx="1.5" fill="#26262e"/><rect x="140" y="199" width="72" height="8" rx="2" fill="#15151b"/>' +
      keys(140, 199, 72, 14, (r, c) => ['#ff4d4d', '#ffd36b', '#a3ff8f', '#6ee7ff', '#8b6cff', '#ff6cb5'][Math.floor(c / 2.4) % 6]) +
      '<path d="M218 203 q0 -5 6 -5 q6 0 6 5 q0 4 -6 4 q-6 0 -6 -4z" fill="#15151b"/><path d="M219 205 q5 2 10 0" stroke="url(#rgb)" stroke-width="1.2" fill="none"/>');
    // Mikrofone
    if (!has('studiomikro')) {
      s += W('mikro', '<g transform="translate(56 0)"><rect x="72" y="200" width="14" height="3" rx="1" fill="#222"/><rect x="78" y="176" width="2" height="24" fill="#333"/><rect x="73" y="160" width="12" height="20" rx="6" fill="#3a3a44"/><path d="M75 166 h8 M75 170 h8 M75 174 h8" stroke="#222"/></g>');
    }
    s += W('studiomikro', '<rect x="286" y="194" width="8" height="10" fill="#222"/><path d="M290 194 L266 128 L128 168" stroke="#333" stroke-width="3" fill="none"/><circle cx="266" cy="128" r="2.5" fill="#555"/>' +
      '<rect x="118" y="160" width="12" height="24" rx="6" fill="#1b1b22" stroke="#555"/><path d="M120 166 h8 M120 170 h8 M120 174 h8" stroke="#444"/><circle cx="111" cy="172" r="8" fill="#000" fill-opacity=".25" stroke="#555" stroke-dasharray="2 2"/>');
    if (has('headset')) {
      PARTS.headset = '<path d="M92 186 q9 -14 18 0" stroke="#2a2a33" stroke-width="3" fill="none"/>' +
        '<rect x="89" y="184" width="6" height="10" rx="2" fill="' + led + '"/><rect x="107" y="184" width="6" height="10" rx="2" fill="' + led + '"/>';
    }
    s += W('mischpult', '<g transform="translate(176 0)"><rect x="58" y="196" width="32" height="8" rx="1" fill="#2a2a33"/><g fill="#6ee7ff"><rect x="62" y="198" width="2" height="4"/><rect x="68" y="199" width="2" height="3"/></g><g fill="#ff6cb5"><rect x="74" y="198" width="2" height="4"/><rect x="80" y="199" width="2" height="3"/></g></g>');
    // Schreibtischlampe (ganz rechts)
    s += W('schreibtischlampe', '<path d="M228 176 L262 200 L236 200z" fill="#fff6d8" opacity=".12"/>' +
      '<ellipse cx="288" cy="202" rx="8" ry="2.5" fill="#2a2a33"/><path d="M288 200 L280 172 L262 168" stroke="#2a2a33" stroke-width="2.5" fill="none"/>' +
      '<path d="M254 164 l12 -2 l2 9 l-12 3z" fill="#2a2a33"/><circle cx="257" cy="173" r="2" fill="#fff6d8"/>');

    // Profi-Kamera auf Stativ (vorne, rechts vom Stuhl)
    s += W('kamera', '<g transform="translate(118 0)"><path d="M62 360 L74 300 L86 360 M74 300 v60" stroke="#222" stroke-width="2.5" fill="none"/><rect x="60" y="282" width="30" height="18" rx="3" fill="#1b1b22"/>' +
      '<circle cx="90" cy="291" r="7" fill="#2a2a33" stroke="#555"/><circle cx="90" cy="291" r="3" fill="#4fb3d9"/><circle cx="65" cy="286" r="1.5" fill="#ff4d4d"/></g>');
    // Teppich
    s += W('teppich', '<ellipse cx="150" cy="335" rx="118" ry="26" fill="' + led + '" opacity=".35"/><ellipse cx="150" cy="335" rx="100" ry="20" fill="none" stroke="#fff" stroke-opacity=".15" stroke-dasharray="4 4"/>');
    // Sitzsack und Katze (vorne rechts)
    s += W('sitzsack', '<g transform="translate(10 6)"><path d="M226 330 q-6 -40 30 -46 q36 4 36 46 q-30 12 -66 0z" fill="#ff6cb5"/><path d="M236 304 q18 -10 40 2" stroke="#fff" stroke-opacity=".25" fill="none" stroke-width="2"/></g>');
    s += W('katze', '<g transform="translate(' + (has('sitzsack') ? '268 302' : '262 330') + ')"><ellipse cx="0" cy="0" rx="14" ry="7" fill="#f0a05a"/><circle cx="12" cy="-3" r="6" fill="#f0a05a"/>' +
      '<path d="M8 -8 l2 -5 l3 4 M14 -8 l2 -5 l2 5" fill="#f0a05a"/><path d="M10 -3 q1 1 2 0 M14 -3 q1 1 2 0" stroke="#5a3a20" fill="none"/><path d="M-14 2 q-8 2 -4 -6" stroke="#f0a05a" stroke-width="3" fill="none"/>' +
      '<text x="18" y="-12" font-size="7" fill="#fff" opacity=".7">z</text></g>');

    // Stuhl mit Avatar (links, damit der Tisch frei sichtbar ist)
    const av = opt.avatar || DEFAULT_AVATAR;
    let ch = '';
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
      const cid = gold ? 'goldstuhl' : 'stuhl';
      PARTS[cid] = chairSvg;
      ch += '<g class="it' + (warn(cid) ? ' warn' : '') + '" data-id="' + cid + '">' + chairSvg + '</g>';
      ch += avatarSvg(av, { owned, headset: has('headset'), led });
      ch += '<rect x="124" y="300" width="24" height="20" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="300" width="24" height="20" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>' +
        '<rect x="116" y="312" width="68" height="10" rx="5" fill="' + c1 + '"/>';
      ch += W('krone', '<path d="M139 178 l3 -12 l5 7 l3 -10 l3 10 l5 -7 l3 12z" fill="#ffcf3f" stroke="#111" stroke-width="1.5"/><circle cx="150" cy="164" r="1.8" fill="#ff6cb5"/>');
    } else if (has('buerostuhl')) {
      const bs = '<rect x="146" y="318" width="8" height="26" fill="#333"/><path d="M150 344 l-26 10 M150 344 l26 10 M150 344 l0 14" stroke="#333" stroke-width="4"/>' +
        '<circle cx="124" cy="355" r="3.5" fill="#111"/><circle cx="176" cy="355" r="3.5" fill="#111"/><circle cx="150" cy="360" r="3.5" fill="#111"/>' +
        '<rect x="126" y="226" width="48" height="72" rx="10" fill="#4a4f5c"/><rect x="132" y="232" width="36" height="60" rx="8" fill="#5b6170"/>' +
        '<rect x="118" y="300" width="64" height="16" rx="7" fill="#4a4f5c"/>';
      PARTS.buerostuhl = bs;
      ch += '<g class="it' + (warn('buerostuhl') ? ' warn' : '') + '" data-id="buerostuhl">' + bs + '</g>';
      ch += avatarSvg(av, { owned, headset: has('headset'), led });
      ch += '<rect x="124" y="300" width="24" height="20" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="300" width="24" height="20" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>' +
        '<rect x="118" y="312" width="64" height="9" rx="4.5" fill="#4a4f5c"/>';
    } else {
      // einfacher Hocker
      ch += '<ellipse cx="150" cy="300" rx="26" ry="7" fill="#6b5442"/><rect x="128" y="300" width="4" height="40" fill="#4a3b30"/><rect x="168" y="300" width="4" height="40" fill="#4a3b30"/><rect x="148" y="304" width="4" height="34" fill="#4a3b30"/>';
      ch += avatarSvg(av, { owned, headset: has('headset'), led, hocker: true });
      ch += '<rect x="124" y="312" width="24" height="18" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="312" width="24" height="18" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>';
    }
    // Arcade-Automat (vorne links)
    s += W('arcade', '<rect x="4" y="300" width="40" height="112" rx="3" fill="#2a1d4a" stroke="#111" stroke-width="2"/>' +
      '<rect x="4" y="300" width="40" height="15" rx="3" fill="' + led + '"/><text x="24" y="311" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="7" fill="#fff">ARCADE</text>' +
      '<rect x="10" y="320" width="28" height="24" rx="2" fill="#0b0b10"/>' +
      '<g fill="#a3ff8f"><rect x="16" y="326" width="3" height="3"/><rect x="22" y="326" width="3" height="3"/><rect x="28" y="326" width="3" height="3"/><rect x="19" y="331" width="3" height="3"/><rect x="25" y="331" width="3" height="3"/></g><rect x="22" y="339" width="5" height="2" fill="#ff6cb5"/>' +
      '<path d="M4 350 h40 l-4 10 h-32z" fill="#3a2a66" stroke="#111" stroke-width="1.5"/><line x1="15" y1="354" x2="15" y2="348" stroke="#111" stroke-width="2"/><circle cx="15" cy="347" r="2.5" fill="#ff4d4d"/>' +
      '<circle cx="27" cy="355" r="2" fill="#ffd36b"/><circle cx="34" cy="355" r="2" fill="#6ee7ff"/><path d="M8 370 v36 M40 370 v36" stroke="' + led + '" stroke-width="2" opacity=".8"/>');
    s += '<g transform="translate(-62 0)">' + ch + '</g>';
    // Vorne auf dem Boden: Hund, Konsole, Award
    s += W('hund', '<g transform="translate(150 398)"><ellipse cx="0" cy="0" rx="20" ry="9" fill="#c98a4b" stroke="#111" stroke-width="1.5"/>' +
      '<path d="M-19 -2 q-10 -6 -8 -14" stroke="#c98a4b" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="20" cy="-6" r="9" fill="#c98a4b" stroke="#111" stroke-width="1.5"/><ellipse cx="27" cy="-3" rx="5" ry="4" fill="#e7c49a" stroke="#111" stroke-width="1"/><circle cx="30" cy="-4" r="1.6" fill="#111"/>' +
      '<path d="M14 -13 q-6 4 -4 12 q4 -2 6 -8z" fill="#7a4f2a" stroke="#111" stroke-width="1"/><path d="M19 -8 q1.5 1.5 3 0" stroke="#111" stroke-width="1.2" fill="none"/>' +
      '<path d="M8 6 h8 M-14 6 h8" stroke="#111" stroke-width="1.5"/><rect x="11" y="-1" width="4" height="3" rx="1" fill="' + led + '"/></g>');
    s += W('konsole', '<g transform="translate(196 392)"><path d="M0 10 q20 6 40 -2" stroke="#222" stroke-width="1.5" fill="none"/>' +
      '<rect x="-6" y="-2" width="36" height="11" rx="3" fill="#f2f2f2" stroke="#111" stroke-width="1.5"/><rect x="-3" y="2" width="30" height="2" rx="1" fill="' + led + '"/>' +
      '<path d="M36 4 q10 -4 20 0 q5 1 4 7 q-1 5 -5 3 l-4 -3 h-10 l-4 3 q-4 2 -5 -3 q-1 -6 4 -7z" fill="#1d1d24" stroke="#111" stroke-width="1.2"/><circle cx="52" cy="7" r="1.2" fill="#ff6cb5"/><circle cx="41" cy="7" r="1.2" fill="#6ee7ff"/></g>');
    s += W('award', '<g transform="translate(270 388)"><path d="M-12 -32 h24 v8 q0 14 -12 16 q-12 -2 -12 -16z" fill="#ffcf3f" stroke="#111" stroke-width="1.5"/>' +
      '<path d="M-12 -28 q-8 0 -7 7 q1 6 8 6 M12 -28 q8 0 7 7 q-1 6 -8 6" stroke="#ffcf3f" stroke-width="3" fill="none"/>' +
      '<rect x="-3" y="-8" width="6" height="8" fill="#e0b030" stroke="#111" stroke-width="1"/><rect x="-13" y="0" width="26" height="12" rx="2" fill="#1b1b22" stroke="#111" stroke-width="1.5"/>' +
      '<text x="0" y="8.5" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="5" fill="#ffcf3f">MATH AWARD</text><path d="M-6 -28 q2 8 0 14" stroke="#fff" stroke-width="1.5" opacity=".6" fill="none"/></g>');

    // Konfetti
    s += W('konfetti', Array.from({ length: 40 }, (_, i) => {
      const x = (i * 73) % 300, y = -60 + ((i * 131) % 400);
      const c = ['#ffd36b', '#ff6cb5', '#6ee7ff', '#a3ff8f', '#8b6cff'][i % 5];
      return '<rect x="' + x + '" y="' + y + '" width="4" height="2" fill="' + c + '" transform="rotate(' + (i * 37 % 180) + ' ' + x + ' ' + y + ')"/>';
    }).join(''));

    const defs = DEFS;
    // Raum um 110 nach unten schieben: oben Platz für Kopfzeile
    return '<svg class="kanal-scene" viewBox="0 0 300 617" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + defs +
      '<g transform="translate(0 78)">' + s + '</g></svg>';
  }


  // ---------------- Berechnung: Follower, Gegenstände ----------------
  // Follower wachsen mit den grünen Rechnungen (gewichtet nach Bereich), logarithmisch:
  // kleines 1⋅1 fertig ≈ 10K, dazu dividieren ≈ 100K, dazu grosses 1⋅1 ≈ 1 Mio., ganzes 1⋅1 = 10 Mio.
  // Weitere Bereiche bringen zusätzliche Follower. Es zählt die Summe, nicht der Anteil:
  // Schaltet die Lehrperson neue Bereiche frei, verliert niemand Follower.
  const GEWICHT = { k_mal: 1, k_div: 2, g_mal: 4, g_div: 8 };
  const gewicht = id => GEWICHT[id] || 3;

  function tagKey(d) { const x = new Date(d); return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(); }

  function wochenStart(d) {
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Montag
    return x;
  }

  function wochenKey(d) {
    const ws = wochenStart(d);
    return ws.getFullYear() + '-' + (ws.getMonth() + 1) + '-' + ws.getDate();
  }

  // Kanal-Daten mit Standardwerten (alte Version wird übernommen: nur die LED-Farbe bleibt)
  function normKanal(k) {
    k = k || {};
    if (k.v !== 2) k = { led: k.led };
    return {
      v: 2, led: k.led, verdient: k.verdient || 0, ausgegeben: k.ausgegeben || 0,
      reihen: Object.assign({}, k.reihen || {}), kaeufe: (k.kaeufe || []).slice(),
      auswahl: Object.assign({}, k.auswahl || {}), bonusWochen: (k.bonusWochen || []).slice(),
      bonusTitel: (k.bonusTitel || []).slice(), farben: Object.assign({}, k.farben || {})
    };
  }

  function besitz(k, id) { return k.kaeufe.filter(x => x.u === id).length; }
  function anzeige(k, id) {
    const b = besitz(k, id);
    const a = k.auswahl[id];
    return a === undefined || a === null ? b : Math.max(0, Math.min(b, a));
  }

  // Szene-Teile aus den gewählten Upgrades
  // (dazu Avatar-Kleidung, Kanal-Extras und Prestige: alles, was eine id hat)
  function sceneIds(k) {
    const ids = new Set();
    for (const u of UPGRADES) {
      if (u.bereich === 'layout' || u.freischalten) continue;
      const lv = anzeige(k, u.id);
      if (!lv) continue;
      if (u.kumulativ) u.stufen.slice(0, lv).forEach(st => st.ids.forEach(x => ids.add(x)));
      else u.stufen[lv - 1].ids.forEach(x => ids.add(x));
    }
    if (ids.has('loft')) ids.delete('fenster');
    return ids;
  }

  // Im Shop freigeschaltete Frisuren und Haarfarben (für den Avatar-Editor)
  function freieFrisuren(kanalRaw) {
    const k = normKanal(kanalRaw);
    return UPG.frisuren.stufen.slice(0, besitz(k, 'frisuren')).map(x => x.frisur);
  }
  function freieHaarfarben(kanalRaw) {
    const k = normKanal(kanalRaw);
    return UPG.haarfarben.stufen.slice(0, besitz(k, 'haarfarben')).flatMap(x => x.farben);
  }

  // Layout-Einstellungen fürs Üben
  function layout(k) {
    const out = {};
    for (const u of UPGRADES) {
      if (u.bereich !== 'layout') continue;
      const lv = anzeige(k, u.id);
      out[u.id] = lv ? u.stufen[lv - 1].v : null;
    }
    out.farben = Object.assign({}, k.farben || {});
    return out;
  }

  // Follower aus grünen Rechnungen (logarithmisch, am Anfang jeder Stufe schnell)
  function followerFor(settings, stats, sessions) {
    let score = 0;
    for (const b of Facts.aktiveBereiche(settings)) {
      for (const k of Facts.bereichFacts(settings, b.id)) {
        if (Facts.status(stats[k], settings.ziel) === 'green') score += gewicht(b.id);
      }
    }
    const pts = [[0, 1.3], [100, 4], [300, 5], [700, 6], [1500, 7], [3000, 7.5], [6000, 8]];
    let lg = 8 + (score - 6000) / 12000;
    for (let i = 1; i < pts.length; i++) {
      if (score <= pts[i][0]) {
        const t = Math.sqrt((score - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
        lg = pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1]);
        break;
      }
    }
    lg = Math.min(lg, 9);
    const tage30 = new Set((sessions || []).filter(x => Date.now() - new Date(x.started_at) < 30 * 864e5).map(x => tagKey(x.started_at)));
    const bonus = Math.min(0.3, tage30.size * 0.02);
    return { followers: Math.round(Math.pow(10, lg) * (1 + bonus)), tage30: tage30.size };
  }

  // Hauptberechnung: Punkte, Bonus, Warnung, Verlust. Gibt den neuen Kanal-Stand und Ereignisse zurück.
  function compute(settings, stats, sessions, kanalRaw) {
    settings = Facts.withDefaults(settings);
    const k = normKanal(kanalRaw);
    const vorher = JSON.stringify(k);
    const events = [];
    const warnReihen = [];

    // Gruppen (Reihen) prüfen: Punkt verdienen, Warnung, Verlust
    for (const b of Facts.aktiveBereiche(settings)) {
      for (const g of Facts.gruppen(settings, b.id)) {
        const key = (b.legacy ? b.legacy : b.id) + '-' + g.id, facts = g.facts;
        if (!facts.length) continue;
        const info = { bereich: b.name, gruppe: g.name, kurz: g.kurz, text: (b.einmaleins ? 'die ' + g.name : '«' + g.name + '»') + ' (' + b.name + ')' };
        const komplett = facts.every(f => Facts.status(stats[f], settings.ziel) === 'green');
        if (!k.reihen[key]) {
          if (komplett) { k.reihen[key] = true; k.verdient++; events.push(Object.assign({ typ: 'punkt' }, info)); }
          continue;
        }
        const gelb = facts.filter(f => Facts.wackelt(stats[f], settings.ziel)).length;
        const maxFalsch = Math.max(0, ...facts.map(f => (stats[f] && stats[f].falsch_seit_gruen) || 0));
        if (gelb >= 2 || maxFalsch > 3) {
          // Verlust: zuletzt gekauftes Upgrade eine Stufe zurück (oder ein noch nicht ausgegebener Punkt)
          k.reihen[key] = false;
          const last = k.kaeufe.pop();
          if (last) {
            const u = UPG[last.u], lv = besitz(k, last.u) + 1;
            if (k.auswahl[last.u] !== undefined) k.auswahl[last.u] = Math.min(k.auswahl[last.u], lv - 1);
            events.push(Object.assign({ typ: 'verlust', upgrade: u ? u.stufen[lv - 1].name : '' }, info));
          } else if (k.verdient - k.ausgegeben > 0) {
            k.ausgegeben++;
            events.push(Object.assign({ typ: 'verlust', punkt: true }, info));
          } else {
            events.push(Object.assign({ typ: 'verlust', nichts: true }, info));
          }
        } else if (gelb >= 1 || maxFalsch >= 3) {
          warnReihen.push(info);
        }
      }
    }

    // Follower und Bonus für neue Titel
    const fl = followerFor(settings, stats, sessions);
    const titel = ruhm(fl.followers).titel;
    RUHM.filter(x => x.ab > 0 && fl.followers >= x.ab).forEach(x => {
      if (!k.bonusTitel.includes(x.titel)) { k.bonusTitel.push(x.titel); k.verdient++; events.push({ typ: 'bonus', grund: 'Titel ' + x.titel }); }
    });
    // Bonus fürs Wochenziel (3 Übungstage in einer Woche)
    const proWoche = {};
    (sessions || []).forEach(x => { const w = wochenKey(x.started_at); (proWoche[w] = proWoche[w] || new Set()).add(tagKey(x.started_at)); });
    Object.keys(proWoche).forEach(w => {
      if (proWoche[w].size >= 3 && !k.bonusWochen.includes(w)) { k.bonusWochen.push(w); k.verdient++; events.push({ typ: 'bonus', grund: 'Wochenziel' }); }
    });
    if (k.bonusWochen.length > 30) k.bonusWochen = k.bonusWochen.slice(-30);

    // Warnung: das zuletzt gekaufte Upgrade blinkt rot
    const lastKauf = k.kaeufe[k.kaeufe.length - 1];
    let warnUpgrade = null;
    const warn = new Set();
    if (warnReihen.length && lastKauf) {
      const u = UPG[lastKauf.u], lv = besitz(k, lastKauf.u);
      warnUpgrade = { id: u.id, name: u.stufen[lv - 1].name, bereich: u.bereich };
      if (u.bereich === 'setup' && anzeige(k, u.id) === lv) neueIds(u, lv).forEach(x => warn.add(x));
    }

    // Live-Tage diese Woche
    const ws = wochenStart(Date.now());
    const wocheTage = new Set((sessions || []).filter(x => new Date(x.started_at) >= ws).map(x => tagKey(x.started_at)));
    const heute = (sessions || []).some(x => tagKey(x.started_at) === tagKey(Date.now()));
    const letzte = (sessions || []).reduce((a, x) => Math.max(a, +new Date(x.started_at)), 0);
    const seed = Math.floor(Date.now() / 6e4);
    const followers = fl.followers;
    const viewers = followers < 10 ? Math.max(1, Math.round(followers / 3)) : Math.round(followers * 0.006 + (seed % 7));

    return {
      kanal: k, geaendert: JSON.stringify(k) !== vorher, events,
      punkte: k.verdient - k.ausgegeben, verdient: k.verdient,
      warnReihen, warnUpgrade, warn,
      owned: sceneIds(k), layout: layout(k),
      followers, viewers, titel, live: heute, wocheTage: wocheTage.size, tage30: fl.tage30, letzte
    };
  }

  // Upgrade kaufen (gibt neuen Kanal oder null zurück)
  function kaufen(kanalRaw, id) {
    const k = normKanal(kanalRaw);
    const u = UPG[id];
    if (!u) return null;
    const lv = besitz(k, id) + 1;
    if (lv > u.stufen.length) return null;
    const preis = kosten(u, lv);
    if (k.verdient - k.ausgegeben < preis) return null;
    k.kaeufe.push({ u: id });
    k.ausgegeben += preis;
    k.auswahl[id] = lv;
    return k;
  }

  // Farbe für ein Layout-Upgrade wählen (gratis); 'bunt' = Standard
  const LAYOUT_FARBEN = ['bunt', '#8b6cff', '#ff6cb5', '#38bdf8', '#34d399', '#fbbf24', '#f87171', '#22d3ee', '#e9e6e0'];
  function farbeWaehlen(kanalRaw, id, farbe) {
    const k = normKanal(kanalRaw);
    if (farbe === 'bunt') delete k.farben[id]; else k.farben[id] = farbe;
    return k;
  }
  // Welche Layout-Upgrades eine Farbwahl haben
  function hatFarbe(id, v) {
    if (id === 'tasten' || id === 'hintergrund') return true;
    if (id === 'zeitbalken') return v === 'laser';
    return false;
  }

  // Eine bereits gekaufte Stufe anzeigen (0 = ausgeschaltet)
  function waehlen(kanalRaw, id, lv) {
    const k = normKanal(kanalRaw);
    k.auswahl[id] = Math.max(0, Math.min(lv, besitz(k, id)));
    return k;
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
    if (ev.punkte) out.push(msg(ev.punkte > 1 ? ev.punkte + ' neue Upgrade-Punkte?! ⭐⭐' : 'neuer Upgrade-Punkt ⭐ was holst du dir?', i++));
    if (ev.verlust) out.push(msg('oh nein, das Upgrade 😢 aber du holst es dir zurück, ich glaub an dich 💜', i++));
    else if (ev.warn) out.push(msg('da wackelt was ⚠️ du schaffst das, kurz üben 💪', i++));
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

  // Chat zu Ereignissen ausserhalb einer Runde (z. B. Wochenbonus)
  function eventChat(events) {
    const out = [];
    let i = Math.floor(Math.random() * 100);
    events.forEach(e => {
      if (e.typ === 'bonus') out.push(msg(e.grund === 'Wochenziel' ? 'Wochenziel geschafft! +1 ⭐ 🔥' : e.grund + '! +1 ⭐ 🎉', i++));
      if (e.typ === 'punkt') out.push(msg(e.kurz + ' sitzen komplett! +1 ⭐', i++));
      if (e.typ === 'verlust') out.push(msg('ich glaub an dich, komme später wieder 💜', i++));
    });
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
  function avatarHead(av, owned) {
    return '<svg viewBox="126 160 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="126" y="160" width="48" height="48" fill="#2b2b33"/>' + avatarSvg(av, { owned, noAnim: true }) + '</svg>';
  }

  // ---------------- Avatar-Vorschau ----------------
  function avatarPreview(av, owned) {
    return '<svg viewBox="100 150 100 185" xmlns="http://www.w3.org/2000/svg" class="avatar-preview">' +
      '<rect x="100" y="150" width="100" height="185" fill="#2b2b33"/>' +
      '<rect x="122" y="196" width="56" height="110" rx="14" fill="#1b1b22"/>' +
      avatarSvg(av, { owned }) +
      '<rect x="124" y="300" width="24" height="20" rx="6" fill="#2d3a5c" stroke="#111" stroke-width="2"/><rect x="152" y="300" width="24" height="20" rx="6" fill="#24304d" stroke="#111" stroke-width="2"/>' +
      '</svg>';
  }

  // ---------------- Handy ----------------
  // data: { nickname, followers, viewers, live, owned:Set, warn:Set, led, chat:[{user, text, color}] }
  function phone(container, data) {
    const r = ruhm(data.followers || 0);
    const name = kanalName(data.nickname);
    const chat = (data.chat || []).slice(-3);
    const own = data.owned || new Set();
    const led = data.led || '#8b6cff';
    container.innerHTML =
      '<div class="phone' + (own.has('goldrahmen') ? ' gold' : '') + '">' +
        '<div class="phone-screen">' +
          scene(data.owned || new Set(), { name, followers: data.followers, led: data.led, warn: data.warn, avatar: data.avatar }) +
          '<div class="ph-status"><span>9:41</span><span class="ph-notch"></span><span>📶 🔋</span></div>' +
          '<div class="ph-head' + (own.has('banner') ? ' banner" style="--bc:' + led + ';--bc2:' + tone(led, -0.45) : '') + '">' +
            '<div class="ph-avatar">' + (data.avatar ? avatarHead(data.avatar, own) : esc(name.slice(4, 5) || 'M')) + '</div>' +
            '<div class="ph-who"><b>@' + esc(name) + (own.has('verifiziert') ? ' <span class="ph-verified" title="verifiziert">✓</span>' : '') + '</b><span>' + (data.hideFollowers ? esc(r.titel) : fmtFollower(data.followers || 0) + ' Follower') + '</span></div>' +
            (data.live ? '<span class="ph-live">LIVE</span>' : '<span class="ph-off">OFFLINE</span>') +
            (data.hideFollowers ? '' : '<span class="ph-viewers">👁 ' + fmtFollower(data.viewers || 0) + '</span>') +
          '</div>' +
          (data.hideFollowers ? '' : '<div class="ph-title">' + esc(r.titel) + '</div>') +
          (data.banner ? '<div class="ph-banner">' + esc(data.banner) + '</div>' : '') +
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
    while (chat.children.length > 3) chat.removeChild(chat.firstChild);
  }

  window.Kanal = { freieFrisuren, freieHaarfarben, plaketteBis, LAYOUT_FARBEN, farbeWaehlen, hatFarbe, eventChat, UPGRADES, UPG, kosten, neueIds, normKanal, besitz, anzeige, sceneIds, layout, kaufen, waehlen, avatarHead, itemIcon, compute, recapChat, startChat, randomPositiv, pushChat, avatarPreview, tone, RUHM, AVATAR_OPTIONEN, AVATAR_NAMEN, DEFAULT_AVATAR, ruhm, fmtFollower, kanalName, avatarSvg, scene, phone };
})();
