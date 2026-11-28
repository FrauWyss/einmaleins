// Gemeinsame Logik: Kategorien, Bereiche, Rechnungen, Status und Farben
//
// Ein «Bereich» ist ein Übungsgebiet mit eigenen Rechnungen, z. B. «Kleines 1⋅1» oder «Quadratzahlen».
// Bereiche gehören zu Kategorien (Multiplikation, Division, Negative Zahlen …) und sind in Gruppen
// eingeteilt (beim 1⋅1 die Reihen). Jede komplett grüne Gruppe gibt einen Upgrade-Punkt.
//
// Schlüssel einer Rechnung:
//   m-7-3        7 ⋅ 3                (kleines bzw. grosses 1⋅1)
//   d-7-3        21 : 7 bzw. 21 : 3   (dividieren; «flip» dreht die Aufgabe)
//   qu-13        13²                  wu-13   √169
//   np-n3-8      −3 + 8               nm-6-n2   6 − (−2)       (n = negativ)
//   nx-n7-8      −7 ⋅ 8               nq-n56-8  −56 : 8
//   zm-3.7-100   3,7 ⋅ 100            zd-36-100 36 : 100
//   bp-3_4       3/4 in %             bd-3_4    3/4 als Dezimalzahl
//   dp-0.2       0,2 in %             pd-25     25 % als Dezimalzahl
//   pv-25-60     25 % von 60          ps-12-48  12 von 48 in %
//   pr-91        Ist 91 eine Primzahl?          tb-3-84   Ist 84 durch 3 teilbar?
//   ul-4.5-km-m  4,5 km in m   (ug Gewicht, uh Hohlmass, uz Zeit)
(function () {
  const DEFAULT_ZUSATZ = {
    quadrat: 1, wurzel: 1, neg_plus: 2, neg_mal: 2, zehner: 3, bdp: 3, prozent: 4,
    prim: 2, teiler: 3, laenge: 3, gewicht: 3, hohl: 3, zeit: 4, flaeche: 4, volumen: 4
  };

  const DEFAULT_SETTINGS = {
    bereiche: ['k_mal', 'k_div', 'g_mal', 'g_div'],
    reihen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    lesezeit: 1,           // Sekunden zum Lesen der Aufgabe
    tippzeit: 1,           // Sekunden pro getipptem Zeichen des Resultats
    zuschlag_gross: 2,     // zusätzliche Sekunden beim grossen 1⋅1 (und Quadratzahlen ab 11²)
    zuschlag_division: 0,  // zusätzliche Sekunden beim 1⋅1 dividieren
    leichte_reihen: [2, 5], // Merkreihen, die schneller gehen sollen (nur kleines 1⋅1)
    abzug_leicht: 0.5,     // so viele Sekunden weniger bei leichten Reihen
    abzug_einer: 1,        // Faktor 1 (1 ⋅ 7, 7 : 1, 7 : 7): so viele Sekunden weniger, ohne Zuschläge
    zusatz: DEFAULT_ZUSATZ, // Denkzeit pro Bereich (ausser 1⋅1), in Sekunden
    ziel: 3,
    ziel_streng: 5,       // für Aufgabentypen mit neuen Zahlen und Ja/Nein-Fragen (Raten!)
    aufgaben_pro_runde: 20
  };

  const KATEGORIEN = [
    { id: 'mult', name: 'Multiplikation', icon: '✖️' },
    { id: 'div', name: 'Division', icon: '➗' },
    { id: 'mix', name: 'Mal und geteilt gemischt', icon: '🔀' },
    { id: 'pot', name: 'Quadratzahlen und Wurzeln', icon: '²' },
    { id: 'neg', name: 'Negative Zahlen', icon: '➖' },
    { id: 'dez', name: 'Dezimalzahlen', icon: ',' },
    { id: 'bdp', name: 'Brüche und Prozente', icon: '%' },
    { id: 'teil', name: 'Teiler und Primzahlen', icon: '🔍' },
    { id: 'masse', name: 'Masse umrechnen', icon: '📏' }
  ];

  // ---------------- Hilfsfunktionen ----------------
  const enc = x => (x < 0 ? 'n' : '') + String(Math.abs(x));
  const dec = t => (t[0] === 'n' ? -Number(t.slice(1)) : Number(t));
  const rund = x => Math.round(x * 1e6) / 1e6;
  // Zahl schweizerisch schreiben: Dezimalkomma, echtes Minuszeichen
  function fz(x) {
    const r = rund(x);
    let s = String(Math.abs(r));
    if (s.includes('e')) s = Math.abs(r).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    return (r < 0 ? '−' : '') + s.replace('.', ',');
  }
  const kl = x => (x < 0 ? '(' + fz(x) + ')' : fz(x)); // zweite Zahl in Klammern, wenn negativ
  const frac = (z, n) => '<span class="frac"><span>' + z + '</span><span>' + n + '</span></span>';
  const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));
  const M = (x, y) => x + ' ⋅ ' + y;

  // ---------------- Feste Aufgabenlisten ----------------
  // ---------------- Aufgabentypen (Rechenwege) ----------------
  // Bei Rechenwegen sind die Zahlen jedes Mal neu. Grün wird nicht eine einzelne Rechnung,
  // sondern der Aufgabentyp (z. B. «minus eine negative Zahl»), wenn er oft genug hintereinander
  // richtig und schnell gelöst wurde. Schlüssel: Präfix + «-t…», z. B. np-t5, tb-t3, ul-t-km-m.
  // gen() liefert eine konkrete Rechnung im normalen Schlüssel-Format (z. B. nm-6-n2).
  const I = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const W = arr => arr[Math.floor(Math.random() * arr.length)];
  const TYP = {};
  function typ(key, name, kurz, gen) { TYP[key] = { key, name, kurz, gen }; return key; }
  const gruppe = (id, name, kurz, keys) => ({ id, name, kurz, facts: keys });
  function nochmal(gen) { for (let i = 0; i < 100; i++) { const k = gen(); if (k) return k; } return gen(); }

  const NEG_PLUS = [
    gruppe('a', 'Plus mit negativen Zahlen', 'die Plus-Rechnungen mit negativen Zahlen', [
      typ('np-t1', 'Negativ plus positiv', '−7 + 3', () => 'np-' + enc(-I(1, 15)) + '-' + enc(I(1, 15))),
      typ('np-t2', 'Plus eine negative Zahl', '4 + (−9)', () => 'np-' + enc(I(1, 15)) + '-' + enc(-I(1, 15))),
      typ('np-t3', 'Negativ plus negativ', '−5 + (−6)', () => 'np-' + enc(-I(1, 15)) + '-' + enc(-I(1, 15)))]),
    gruppe('b', 'Minus mit negativen Zahlen', 'die Minus-Rechnungen mit negativen Zahlen', [
      typ('np-t4', 'Minus mit negativem Ergebnis', '3 − 8', () => nochmal(() => { const a = I(1, 12), b = I(2, 15); return a < b ? 'nm-' + a + '-' + b : null; })),
      typ('np-t5', 'Minus eine negative Zahl', '6 − (−2)', () => 'nm-' + enc(I(1, 15)) + '-' + enc(-I(1, 15))),
      typ('np-t6', 'Negativ minus …', '−4 − 5, −4 − (−7)', () => 'nm-' + enc(-I(1, 15)) + '-' + enc(W([1, -1]) * I(1, 15)))])
  ];

  const NEG_MAL = (function () {
    const m = (sa, sb) => () => { const x = I(2, 10), y = I(2, 10); return 'nx-' + enc(sa * x) + '-' + enc(sb * y); };
    const d = (sa, sb) => () => { const x = I(2, 10), y = I(2, 10); return 'nq-' + enc(sa * x * y) + '-' + enc(sb * y); };
    return [
      gruppe('a', 'Mal mit negativen Zahlen', 'die Mal-Rechnungen mit negativen Zahlen', [
        typ('nx-t1', 'Negativ mal positiv', '−7 ⋅ 8', m(-1, 1)), typ('nx-t2', 'Positiv mal negativ', '7 ⋅ (−8)', m(1, -1)), typ('nx-t3', 'Negativ mal negativ', '−7 ⋅ (−8)', m(-1, -1))]),
      gruppe('b', 'Geteilt mit negativen Zahlen', 'die Geteilt-Rechnungen mit negativen Zahlen', [
        typ('nx-t4', 'Negativ durch positiv', '−56 : 8', d(-1, 1)), typ('nx-t5', 'Positiv durch negativ', '56 : (−8)', d(1, -1)), typ('nx-t6', 'Negativ durch negativ', '−56 : (−8)', d(-1, -1))])
    ];
  })();

  const ZEHNER = (function () {
    const zahl = () => W([() => I(1, 99), () => I(100, 999), () => I(1, 99) / 10, () => I(101, 999) / 10, () => I(101, 999) / 100, () => I(1, 9) / 100])();
    const mal = p => () => 'zm-' + rund(zahl()) + '-' + p;
    const durch = p => () => 'zd-' + rund(p === 1000 ? I(1, 9999) : W([() => I(1, 999), () => I(11, 999) / 10])()) + '-' + p;
    return [
      gruppe('a', 'Mal 10, 100, 1000', 'die Mal-Rechnungen mit 10, 100, 1000', [
        typ('zm-t1', 'Mal 10', '3,7 ⋅ 10', mal(10)), typ('zm-t2', 'Mal 100', '3,7 ⋅ 100', mal(100)), typ('zm-t3', 'Mal 1000', '3,7 ⋅ 1000', mal(1000))]),
      gruppe('b', 'Durch 10, 100, 1000', 'die Geteilt-Rechnungen mit 10, 100, 1000', [
        typ('zm-t4', 'Durch 10', '45 : 10', durch(10)), typ('zm-t5', 'Durch 100', '45 : 100', durch(100)), typ('zm-t6', 'Durch 1000', '45 : 1000', durch(1000))])
    ];
  })();

  const PROZENT = (function () {
    const von = (ps, gen) => () => 'pv-' + W(ps) + '-' + gen();
    return [
      gruppe('a', '10 %, 50 % und 1 %', 'die Rechnungen mit 10 %, 50 % und 1 %', [
        typ('pv-t1', '10 %', '10 % von 80', von([10], () => 10 * I(2, 99))),
        typ('pv-t2', '50 %', '50 % von 46', von([50], () => 2 * I(2, 99))),
        typ('pv-t3', '1 %', '1 % von 300', von([1], () => 100 * I(1, 50)))]),
      gruppe('b', '25 %, 20 % und 5 %', 'die Rechnungen mit 25 %, 20 % und 5 %', [
        typ('pv-t4', '25 %', '25 % von 60', von([25], () => 4 * I(2, 50))),
        typ('pv-t5', '20 %', '20 % von 35', von([20], () => 5 * I(2, 40))),
        typ('pv-t6', '5 %', '5 % von 80', von([5], () => 20 * I(1, 30)))]),
      gruppe('c', '75 %, 30 % … und über 100 %', 'die schwierigeren Prozente', [
        typ('pv-t7', '75 %', '75 % von 40', von([75], () => 4 * I(2, 30))),
        typ('pv-t8', '30 %, 40 %, 60 % …', '30 % von 50', von([30, 40, 60, 70, 80, 90], () => 10 * I(2, 30))),
        typ('pv-t9', '150 % und 200 %', '150 % von 40', von([150, 200], () => 2 * I(2, 50)))]),
      gruppe('d', 'Wie viel Prozent?', 'die Prozentsätze', [
        typ('pv-t10', 'Wie viel Prozent?', '12 von 48', () => {
          const p = W([5, 10, 20, 25, 40, 50, 60, 75, 80]), base = 100 / ggt(p, 100), g = base * I(1, Math.max(1, Math.floor(200 / base)));
          return 'ps-' + (g * p / 100) + '-' + g;
        })])
    ];
  })();

  const TEILER = (function () {
    const t = d => typ('tb-t' + d, 'Durch ' + d + ' teilbar?', 'durch ' + d, () => {
      let n = I(100, 999);
      if (Math.random() < 0.5) { n -= n % d; if (n < 100) n += d; }
      else {
        if ((d === 9 || d === 6 || d === 4) && Math.random() < 0.6) { const h = d === 4 ? 2 : 3; n -= n % h; }
        while (n % d === 0) n += (d === 9 ? 3 : d === 4 || d === 6 ? 2 : 1);
      }
      return 'tb-' + d + '-' + n;
    });
    return [
      gruppe('a', 'Durch 2, 5 und 10', 'die Teiler 2, 5 und 10', [t(2), t(5), t(10)]),
      gruppe('b', 'Durch 3 und 9', 'die Teiler 3 und 9', [t(3), t(9)]),
      gruppe('c', 'Durch 4 und 6', 'die Teiler 4 und 6', [t(4), t(6)])
    ];
  })();

  const BDP = [
    { id: '1', name: 'Bruch in Prozent (3/4 = 75 %)', kurz: 'die Brüche in Prozent',
      facts: ['1_2', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_10', '3_10', '7_10', '1_20', '1_25'].map(x => 'bp-' + x) },
    { id: '2', name: 'Dezimalzahl in Prozent (0,2 = 20 %)', kurz: 'die Dezimalzahlen in Prozent',
      facts: [0.5, 0.25, 0.75, 0.2, 0.1, 0.05, 0.4, 0.01, 0.9, 0.35, 0.6, 1.5].map(x => 'dp-' + x) },
    { id: '3', name: 'Prozent in Dezimalzahl (25 % = 0,25)', kurz: 'die Prozente als Dezimalzahl',
      facts: [50, 25, 75, 20, 10, 5, 1, 40, 80, 12, 30, 150].map(x => 'pd-' + x) },
    { id: '4', name: 'Bruch in Dezimalzahl (3/4 = 0,75)', kurz: 'die Brüche als Dezimalzahl',
      facts: ['1_2', '1_4', '3_4', '1_5', '2_5', '4_5', '1_10', '7_10', '1_8', '3_8', '1_20', '3_20'].map(x => 'bd-' + x) }
  ];

  const PRIM_ZAHLEN = (function () {
    const out = [1, 2, 3, 5, 7];
    for (let n = 9; n <= 99; n += 2) if (n % 5 !== 0) out.push(n);
    return out;
  })();
  const PRIM = [
    { id: '1', name: 'Bis 30', kurz: 'die Primzahlen bis 30', facts: PRIM_ZAHLEN.filter(n => n <= 30).map(n => 'pr-' + n) },
    { id: '2', name: '31 bis 60', kurz: 'die Primzahlen von 31 bis 60', facts: PRIM_ZAHLEN.filter(n => n > 30 && n <= 60).map(n => 'pr-' + n) },
    { id: '3', name: '61 bis 100', kurz: 'die Primzahlen von 61 bis 100', facts: PRIM_ZAHLEN.filter(n => n > 60).map(n => 'pr-' + n) }
  ];

  // Einheiten: Faktor zur kleinsten Einheit
  const EINHEITEN = {
    ul: { mm: 1, cm: 10, dm: 100, m: 1000, km: 1e6 },
    ug: { g: 1, kg: 1000, t: 1e6 },
    uh: { ml: 1, cl: 10, dl: 100, l: 1000 },
    uz: { s: 1, min: 60, h: 3600, d: 86400 },
    uf: { mm2: 1, cm2: 100, dm2: 1e4, m2: 1e6, a: 1e8, ha: 1e10, km2: 1e12 },
    uv: { mm3: 1, cm3: 1e3, ml: 1e3, dm3: 1e6, l: 1e6, m3: 1e9 }
  };
  const einheitName = (u, x) => (u === 'd' ? (x === 1 ? 'Tag' : 'Tage') : u.replace(/2$/, '²').replace(/3$/, '³'));
  // Masse: pro Einheiten-Paar ein Typ in jede Richtung, die Zahlen sind jedes Mal neu
  function masseGruppen(p, wort, paare) {
    const E = EINHEITEN[p];
    const gx = () => (p === 'uz' ? W([() => I(1, 10), () => W([0.5, 1.5, 2.5, 0.25, 0.75])])()
      : W([() => I(1, 20), () => I(1, 20), () => I(11, 99) / 10, () => I(1, 9) / 10, () => I(1, 99) / 100])());
    const t = (von, nach) => typ(p + '-t-' + von + '-' + nach, einheitName(von, 2) + ' → ' + einheitName(nach, 2), einheitName(von, 2) + ' → ' + einheitName(nach, 2), () => {
      const f = E[von] / E[nach];
      const x = f >= 1 ? gx() : rund(gx() / f);
      return p + '-' + rund(x) + '-' + von + '-' + nach;
    });
    return [
      gruppe('a', 'In die kleinere Einheit', 'die ' + wort + ' in kleinere Einheiten', paare.map(x => t(x[0], x[1]))),
      gruppe('b', 'In die grössere Einheit', 'die ' + wort + ' in grössere Einheiten', paare.map(x => t(x[1], x[0])))
    ];
  }
  const LAENGE = masseGruppen('ul', 'Längen', [['km', 'm'], ['m', 'cm'], ['cm', 'mm'], ['m', 'dm']]);
  const GEWICHT = masseGruppen('ug', 'Gewichte', [['t', 'kg'], ['kg', 'g']]);
  const HOHL = masseGruppen('uh', 'Hohlmasse', [['l', 'dl'], ['l', 'ml'], ['dl', 'ml'], ['l', 'cl']]);
  const ZEIT = masseGruppen('uz', 'Zeiten', [['h', 'min'], ['min', 's'], ['d', 'h']]);
  const FLAECHE = masseGruppen('uf', 'Flächen', [['m2', 'dm2'], ['dm2', 'cm2'], ['cm2', 'mm2'], ['ha', 'a'], ['a', 'm2'], ['km2', 'ha']]);
  const VOLUMEN = masseGruppen('uv', 'Volumen', [['m3', 'dm3'], ['dm3', 'cm3'], ['cm3', 'mm3'], ['dm3', 'l'], ['l', 'cm3'], ['m3', 'l']]);

  const range = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
  const POT = (p, a, z) => range(a, z).map(n => p + '-' + n);

  // ---------------- Bereiche ----------------
  // einmaleins: Bereich des 1⋅1 (mit Reihen und Heatmap); legacy: alte Stufen-Nummer (für bisherige Punkte)
  function reihenGruppen(op, gross) {
    return s => s.reihen.filter(r => (gross ? r > 10 : r <= 10)).sort((a, b) => a - b).map(r => ({
      id: String(r), name: r + 'er-Reihe', kurz: 'die ' + r + 'er',
      facts: range(1, 10).map(f => op + '-' + r + '-' + f)
    }));
  }
  const fest = list => () => list;

  const BEREICHE = [
    { id: 'k_mal', kat: 'mult', name: 'Kleines 1⋅1', beispiel: '7 ⋅ 3', legacy: 1, einmaleins: 'm', gruppen: reihenGruppen('m', false) },
    { id: 'g_mal', kat: 'mult', name: 'Grosses 1⋅1', beispiel: '17 ⋅ 8', legacy: 3, einmaleins: 'm', gruppen: reihenGruppen('m', true) },
    { id: 'k_div', kat: 'div', name: 'Kleines 1⋅1 dividieren', beispiel: '21 : 7', legacy: 2, einmaleins: 'd', gruppen: reihenGruppen('d', false) },
    { id: 'g_div', kat: 'div', name: 'Grosses 1⋅1 dividieren', beispiel: '136 : 17', legacy: 4, einmaleins: 'd', gruppen: reihenGruppen('d', true) },
    { id: 'quadrat', kat: 'pot', name: 'Quadratzahlen', beispiel: '13²', gruppen: fest([
      { id: '1', name: '1² bis 10²', kurz: 'die Quadratzahlen bis 10²', facts: POT('qu', 1, 10) },
      { id: '2', name: '11² bis 20²', kurz: 'die Quadratzahlen von 11² bis 20²', facts: POT('qu', 11, 20) }]) },
    { id: 'wurzel', kat: 'pot', name: 'Wurzeln', beispiel: '√169', gruppen: fest([
      { id: '1', name: '√1 bis √100', kurz: 'die Wurzeln bis √100', facts: POT('wu', 1, 10) },
      { id: '2', name: '√121 bis √400', kurz: 'die Wurzeln von √121 bis √400', facts: POT('wu', 11, 20) }]) },
    { id: 'neg_plus', kat: 'neg', name: 'Plus und minus', beispiel: '−7 + 3', tasten: 'extra', gruppen: fest(NEG_PLUS) },
    { id: 'neg_mal', kat: 'neg', name: 'Mal und geteilt', beispiel: '−7 ⋅ 8', tasten: 'extra', gruppen: fest(NEG_MAL) },
    { id: 'zehner', kat: 'dez', name: 'Mal und durch 10, 100, 1000', beispiel: '3,7 ⋅ 100', tasten: 'extra', gruppen: fest(ZEHNER) },
    { id: 'bdp', kat: 'bdp', name: 'Bruch, Dezimalzahl, Prozent', beispiel: '3/4 = ? %', tasten: 'extra', gruppen: fest(BDP) },
    { id: 'prozent', kat: 'bdp', name: 'Prozentrechnen', beispiel: '25 % von 60', tasten: 'extra', gruppen: fest(PROZENT) },
    { id: 'prim', kat: 'teil', name: 'Primzahlen', beispiel: 'Ist 91 prim?', tasten: 'janein', gruppen: fest(PRIM) },
    { id: 'teiler', kat: 'teil', name: 'Teilbarkeit', beispiel: 'Ist 84 durch 3 teilbar?', tasten: 'janein', gruppen: fest(TEILER) },
    { id: 'laenge', kat: 'masse', name: 'Längen', beispiel: '4,5 km = ? m', tasten: 'extra', gruppen: fest(LAENGE) },
    { id: 'gewicht', kat: 'masse', name: 'Gewichte', beispiel: '250 g = ? kg', tasten: 'extra', gruppen: fest(GEWICHT) },
    { id: 'hohl', kat: 'masse', name: 'Hohlmasse', beispiel: '3 dl = ? ml', tasten: 'extra', gruppen: fest(HOHL) },
    { id: 'zeit', kat: 'masse', name: 'Zeit', beispiel: '1,5 h = ? min', tasten: 'extra', gruppen: fest(ZEIT) },
    { id: 'flaeche', kat: 'masse', name: 'Flächen', beispiel: '3 m² = ? dm²', tasten: 'extra', gruppen: fest(FLAECHE) },
    { id: 'volumen', kat: 'masse', name: 'Volumen', beispiel: '2 m³ = ? dm³', tasten: 'extra', gruppen: fest(VOLUMEN) }
  ];
  const B = {};
  BEREICHE.forEach(b => { B[b.id] = b; });

  // Mischungen (keine eigene Statistik, nur zum Üben)
  const MIXE = [
    { id: 'k_mix', kat: 'mix', name: 'Kleines 1⋅1 gemischt', beispiel: '7 ⋅ 3 und 21 : 7', teile: ['k_mal', 'k_div'] },
    { id: 'g_mix', kat: 'mix', name: 'Grosses 1⋅1 gemischt', beispiel: '17 ⋅ 8 und 136 : 17', teile: ['g_mal', 'g_div'] }
  ];
  const MX = {};
  MIXE.forEach(m => { MX[m.id] = m; });

  const PREFIX = {
    qu: 'quadrat', wu: 'wurzel', np: 'neg_plus', nm: 'neg_plus', nx: 'neg_mal', nq: 'neg_mal', zm: 'zehner', zd: 'zehner',
    bp: 'bdp', bd: 'bdp', dp: 'bdp', pd: 'bdp', pv: 'prozent', ps: 'prozent', pr: 'prim', tb: 'teiler',
    ul: 'laenge', ug: 'gewicht', uh: 'hohl', uz: 'zeit', uf: 'flaeche', uv: 'volumen'
  };

  function withDefaults(s) {
    const out = Object.assign({}, DEFAULT_SETTINGS, s || {});
    out.reihen = (out.reihen || []).map(Number);
    out.leichte_reihen = (out.leichte_reihen || []).map(Number);
    out.bereiche = (Array.isArray(out.bereiche) ? out.bereiche : DEFAULT_SETTINGS.bereiche).filter(id => B[id]);
    out.zusatz = Object.assign({}, DEFAULT_ZUSATZ, (s && s.zusatz) || {});
    delete out.stufen;
    return out;
  }

  function key(op, reihe, faktor) { return op + '-' + reihe + '-' + faktor; }

  // Nur für 1⋅1-Rechnungen
  function parse(k) {
    const [op, r, f] = k.split('-');
    return { op, reihe: +r, faktor: +f };
  }

  function bereichOf(k) {
    const p = k.split('-')[0];
    if (p === 'm' || p === 'd') return (p === 'm' ? (parse(k).reihe > 10 ? 'g_mal' : 'k_mal') : (parse(k).reihe > 10 ? 'g_div' : 'k_div'));
    return PREFIX[p] || null;
  }
  function bereich(id) { return B[id] || null; }
  // Aufgabentyp mit jedes Mal neuen Zahlen?
  function istTyp(k) { return !!TYP[k]; }
  // So oft hintereinander richtig und schnell, bis grün
  function zielFor(k, settings) {
    const s = withDefaults(settings);
    return (istTyp(k) || k.startsWith('pr-')) ? Math.max(s.ziel, +s.ziel_streng || 5) : s.ziel;
  }
  function istEinmaleins(k) { const p = k[0]; return (p === 'm' || p === 'd') && k[1] === '-'; }

  // Gruppen eines Bereichs (beim 1⋅1 die Reihen aus den Einstellungen)
  function gruppen(settings, id) {
    const s = withDefaults(settings);
    if (MX[id]) {
      // Mischung: gleiche Reihe aus beiden Teilen zusammen
      const a = gruppen(s, MX[id].teile[0]), b = gruppen(s, MX[id].teile[1]);
      return a.map(g => {
        const h = b.find(x => x.id === g.id);
        return { id: g.id, name: g.name + ' (mal und geteilt)', kurz: g.kurz, facts: g.facts.concat(h ? h.facts : []) };
      });
    }
    if (!B[id] || !s.bereiche.includes(id)) return [];
    return B[id].gruppen(s);
  }

  function bereichFacts(settings, id) { return gruppen(settings, id).flatMap(g => g.facts); }

  // Bereiche, die die Lehrperson freigeschaltet hat und die Rechnungen enthalten
  function aktiveBereiche(settings) {
    const s = withDefaults(settings);
    return BEREICHE.filter(b => s.bereiche.includes(b.id) && bereichFacts(s, b.id).length > 0);
  }

  // Alles, was Schüler:innen wählen können: Bereiche und Mischungen
  function wahlListe(settings) {
    const akt = aktiveBereiche(settings), ids = akt.map(b => b.id);
    const mixe = MIXE.filter(m => m.teile.every(t => ids.includes(t)));
    return akt.concat(mixe).sort((a, b) => KATEGORIEN.findIndex(k => k.id === a.kat) - KATEGORIEN.findIndex(k => k.id === b.kat));
  }
  function wahl(id) { return B[id] || MX[id] || null; }
  // Teil-Bereiche einer Wahl (für die Übersicht)
  function teile(id) { return MX[id] ? MX[id].teile : [id]; }

  function allFacts(settings) {
    return aktiveBereiche(settings).flatMap(b => bereichFacts(settings, b.id));
  }

  function aktiveKategorien(settings) {
    const akt = aktiveBereiche(settings);
    return KATEGORIEN.filter(k => akt.some(b => b.kat === k.id)).map(k => Object.assign({}, k, { bereiche: akt.filter(b => b.kat === k.id) }));
  }

  // ---------------- Aufgaben ----------------
  // Ergebnis: { text, html, sub, einheit, eq, typ: 'zahl' | 'janein', answer, antwort }
  // eq = true: nach der Aufgabe steht ein «=», die Antwort folgt im Kästchen.
  function question(k, flip) {
    if (TYP[k]) {
      // neue konkrete Rechnung zum Aufgabentyp
      const kk = TYP[k].gen();
      return Object.assign({}, question(kk), { konkret: kk, label: label(kk), tipp: tipp(kk) });
    }
    const t = k.split('-'), p = t[0];
    const zahl = (text, answer, o) => Object.assign({ text, typ: 'zahl', answer: rund(answer), antwort: fz(answer), eq: true }, o || {});
    if (p === 'm' || p === 'd') {
      const { op, reihe, faktor } = parse(k);
      const pr = reihe * faktor;
      if (op === 'm') return zahl(flip ? M(faktor, reihe) : M(reihe, faktor), pr, { eq: false });
      return flip ? zahl(pr + ' : ' + faktor, reihe, { eq: false }) : zahl(pr + ' : ' + reihe, faktor, { eq: false });
    }
    if (p === 'qu') { const n = +t[1]; return zahl(n + '²', n * n); }
    if (p === 'wu') { const n = +t[1]; return zahl('√' + (n * n), n); }
    if (p === 'np' || p === 'nm' || p === 'nx' || p === 'nq') {
      const a = dec(t[1]), b = dec(t[2]);
      const op = { np: ' + ', nm: ' − ', nx: ' ⋅ ', nq: ' : ' }[p];
      const erg = p === 'np' ? a + b : p === 'nm' ? a - b : p === 'nx' ? a * b : a / b;
      return zahl(fz(a) + op + kl(b), erg);
    }
    if (p === 'zm' || p === 'zd') {
      const a = +t[1], b = +t[2];
      return zahl(fz(a) + (p === 'zm' ? ' ⋅ ' : ' : ') + b, p === 'zm' ? a * b : a / b);
    }
    if (p === 'bp' || p === 'bd') {
      const [z, n] = t[1].split('_').map(Number);
      return zahl(z + '/' + n, p === 'bp' ? z / n * 100 : z / n,
        { html: frac(z, n), einheit: p === 'bp' ? '%' : '', sub: p === 'bd' ? 'als Dezimalzahl' : 'in Prozent' });
    }
    if (p === 'dp') { const x = +t[1]; return zahl(fz(x), x * 100, { einheit: '%', sub: 'in Prozent' }); }
    if (p === 'pd') { const x = +t[1]; return zahl(x + ' %', x / 100, { sub: 'als Dezimalzahl' }); }
    if (p === 'pv') { const a = +t[1], g = +t[2]; return zahl(a + ' % von ' + g, a * g / 100); }
    if (p === 'ps') { const a = +t[1], g = +t[2]; return zahl(a + ' von ' + g, a / g * 100, { einheit: '%', sub: 'Wie viel Prozent?' }); }
    if (p === 'pr') {
      const n = +t[1], ja = istPrim(n);
      return { text: String(n), sub: 'Ist das eine Primzahl?', typ: 'janein', answer: ja ? 'ja' : 'nein', antwort: ja ? 'Ja' : 'Nein',
        satz: n + (ja ? ' ist eine Primzahl' : ' ist keine Primzahl'), kurz: n + ' prim?' };
    }
    if (p === 'tb') {
      const d = +t[1], n = +t[2], ja = n % d === 0;
      return { text: String(n), sub: 'Durch ' + d + ' teilbar?', typ: 'janein', answer: ja ? 'ja' : 'nein', antwort: ja ? 'Ja' : 'Nein',
        satz: n + (ja ? ' ist durch ' : ' ist nicht durch ') + d + ' teilbar', kurz: n + ' durch ' + d + '?' };
    }
    if (EINHEITEN[p]) {
      const x = +t[1], von = t[2], nach = t[3], E = EINHEITEN[p];
      const erg = x * E[von] / E[nach];
      return zahl(fz(x) + ' ' + einheitName(von, x), erg, { einheit: einheitName(nach, rund(erg)) });
    }
    return zahl(k, 0);
  }

  function istPrim(n) {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  }
  function kleinsterTeiler(n) { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n; }

  function label(k, flip) {
    if (TYP[k]) return TYP[k].name + (TYP[k].kurz === TYP[k].name || TYP[k].kurz.startsWith('durch') ? '' : ' (z. B. ' + TYP[k].kurz + ')');
    const q = question(k, flip);
    if (q.typ === 'janein') return q.satz;
    return q.text + ' = ' + q.antwort + (q.einheit ? ' ' + q.einheit : '');
  }

  function shortText(k) { if (TYP[k]) return TYP[k].kurz; const q = question(k); return q.kurz || q.text; }

  // Kurzer Text für eine Kachel in der Übersicht
  function kachelText(k) {
    if (TYP[k]) return TYP[k].name;
    const p = k.split('-')[0], q = question(k);
    if (p === 'tb') return k.split('-')[2] + ' : ' + k.split('-')[1];
    if (p === 'pd' || p === 'bd') return q.text + ' → 0,…';
    if (q.einheit) return q.text + ' → ' + q.einheit;
    return q.text;
  }

  // Antwort prüfen; eingabe ist ein Text aus der Tastatur («−», «,» erlaubt) bzw. «ja»/«nein»
  function zahlAus(s) {
    s = String(s).replace(/−/g, '-').replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }
  function richtig(eingabe, q) {
    if (q.typ === 'janein') return eingabe === q.answer;
    const x = zahlAus(eingabe);
    return !isNaN(x) && Math.abs(x - q.answer) < 1e-9;
  }

  // Welche Tasten braucht ein Bereich (bzw. eine Mischung)?
  function tasten(id) {
    if (MX[id]) return 'basis';
    return (B[id] && B[id].tasten) || 'basis';
  }

  // ---------------- Rechentipps für den Offline-Modus ----------------
  function tippEinmaleins(k, flip) {
    const { op, reihe, faktor } = parse(k);
    const p = reihe * faktor;
    if (op === 'd') {
      const div = flip ? faktor : reihe, erg = flip ? reihe : faktor;
      return 'Welche Zahl mal ' + div + ' gibt ' + p + '? ' + tippEinmaleins('m-' + div + '-' + erg, false);
    }
    const a = flip ? faktor : reihe, b = flip ? reihe : faktor;
    if (a > 10 || b > 10) {
      const g = a > 10 ? a : b, k2 = a > 10 ? b : a, e = g - 10;
      if (k2 === 1) return M(a, b) + ' = ' + p;
      return M(a, b) + ' = ' + M(10, k2) + ' + ' + M(e, k2) + ' = ' + (10 * k2) + ' + ' + (e * k2) + ' = ' + p;
    }
    if (a === 1 || b === 1) return 'Mal 1 bleibt die Zahl gleich: ' + M(a, b) + ' = ' + p;
    if (b === 10 || a === 10) return 'Mal 10: einfach eine 0 anhängen. ' + M(a, b) + ' = ' + p;
    if (b === 2 || a === 2) return 'Mal 2 heisst verdoppeln: ' + (b === 2 ? a : b) + ' + ' + (b === 2 ? a : b) + ' = ' + p;
    if (b === 5 || a === 5) { const x = b === 5 ? a : b; return 'Mal 5 ist die Hälfte von mal 10: ' + M(x, 10) + ' = ' + (x * 10) + ', die Hälfte ist ' + p; }
    if (b === 9) return M(a, 9) + ' = ' + M(a, 10) + ' − ' + a + ' = ' + (a * 10) + ' − ' + a + ' = ' + p;
    if (b >= 6) return M(a, b) + ' = ' + M(a, 5) + ' + ' + M(a, b - 5) + ' = ' + (a * 5) + ' + ' + (a * (b - 5)) + ' = ' + p;
    if (b === 4) return 'Mal 4 heisst zweimal verdoppeln: ' + a + ' → ' + (a * 2) + ' → ' + p;
    if (b === 3) return M(a, 3) + ' = ' + M(a, 2) + ' + ' + a + ' = ' + (a * 2) + ' + ' + a + ' = ' + p;
    return M(a, b) + ' = ' + p;
  }

  const STELLEN = { 10: 1, 100: 2, 1000: 3 };
  const STELLEN_TEXT = { 1: 'eine Stelle', 2: '2 Stellen', 3: '3 Stellen' };

  function tipp(k, flip) {
    if (TYP[k]) return TYP[k].name + ', z. B. ' + TYP[k].kurz;
    if (istEinmaleins(k)) return tippEinmaleins(k, flip);
    const t = k.split('-'), p = t[0], q = question(k, flip);
    if (p === 'qu') {
      const n = +t[1];
      if (n <= 10) return n + '² = ' + M(n, n) + ' = ' + n * n;
      return n + '² = ' + M(n, n) + ' = ' + M(10, n) + ' + ' + M(n - 10, n) + ' = ' + (10 * n) + ' + ' + ((n - 10) * n) + ' = ' + n * n;
    }
    if (p === 'wu') { const n = +t[1]; return 'Welche Zahl mal sich selbst gibt ' + n * n + '? ' + M(n, n) + ' = ' + n * n; }
    if (p === 'np' || p === 'nm') {
      const a = dec(t[1]), b = dec(t[2]);
      if (p === 'np' && b < 0) return 'Plus eine negative Zahl heisst minus: ' + fz(a) + ' + ' + kl(b) + ' = ' + fz(a) + ' − ' + fz(-b) + ' = ' + q.antwort;
      if (p === 'nm' && b < 0) return 'Minus minus wird plus: ' + fz(a) + ' − ' + kl(b) + ' = ' + fz(a) + ' + ' + fz(-b) + ' = ' + q.antwort;
      const schritt = p === 'np' ? b : -b;
      return 'Denk an den Zahlenstrahl: Starte bei ' + fz(a) + ' und geh ' + Math.abs(schritt) + (schritt > 0 ? ' nach rechts' : ' nach links') + '. Du landest bei ' + q.antwort + '.';
    }
    if (p === 'nx' || p === 'nq') {
      const a = dec(t[1]), b = dec(t[2]), gleich = (a < 0) === (b < 0);
      const ohne = Math.abs(a) + (p === 'nx' ? ' ⋅ ' : ' : ') + Math.abs(b) + ' = ' + fz(Math.abs(q.answer));
      return (gleich ? 'Gleiche Vorzeichen geben plus. ' : 'Verschiedene Vorzeichen geben minus. ') + ohne + ', also ' + q.antwort + '.';
    }
    if (p === 'zm' || p === 'zd') {
      const s = STELLEN[+t[2]];
      return (p === 'zm' ? 'Mal ' : 'Durch ') + t[2] + ': Das Komma rückt ' + STELLEN_TEXT[s] + ' nach ' + (p === 'zm' ? 'rechts' : 'links') + '. ' + fz(+t[1]) + ' → ' + q.antwort;
    }
    if (p === 'bp' || p === 'bd') {
      const [z, n] = t[1].split('_').map(Number);
      if (100 % n === 0) {
        const f = 100 / n, h = z * f;
        return z + '/' + n + ' = ' + h + '/100 (oben und unten mal ' + f + ')' + (p === 'bp' ? ' = ' + h + ' %' : ' = ' + fz(h / 100));
      }
      if (1000 % n === 0) { const f = 1000 / n; return z + '/' + n + ' = ' + (z * f) + '/1000 = ' + fz(z / n); }
      return z + '/' + n + ' = ' + z + ' : ' + n + ' = ' + q.antwort;
    }
    if (p === 'dp') return 'Mal 100 rechnen: ' + fz(+t[1]) + ' ⋅ 100 = ' + q.antwort + ', also ' + q.antwort + ' %';
    if (p === 'pd') return t[1] + ' % heisst ' + t[1] + '/100, also ' + t[1] + ' : 100 = ' + q.antwort;
    if (p === 'pv') {
      const a = +t[1], g = +t[2], z = fz(g / 10);
      if (a === 10) return '10 % ist ein Zehntel: ' + g + ' : 10 = ' + q.antwort;
      if (a === 50) return '50 % ist die Hälfte: ' + g + ' : 2 = ' + q.antwort;
      if (a === 1) return '1 % ist ein Hundertstel: ' + g + ' : 100 = ' + q.antwort;
      if (a === 25) return '25 % ist ein Viertel: ' + g + ' : 4 = ' + q.antwort;
      if (a === 20) return '20 % ist ein Fünftel: ' + g + ' : 5 = ' + q.antwort;
      if (a === 5) return '10 % von ' + g + ' = ' + z + ', 5 % ist die Hälfte davon: ' + q.antwort;
      if (a === 75) return '75 % sind drei Viertel: ' + g + ' : 4 = ' + fz(g / 4) + ', mal 3 = ' + q.antwort;
      if (a === 15) return '10 % = ' + z + ', 5 % = ' + fz(g / 20) + ', zusammen ' + q.antwort;
      if (a === 150) return '100 % = ' + g + ', 50 % = ' + fz(g / 2) + ', zusammen ' + q.antwort;
      if (a === 200) return '200 % ist das Doppelte: ' + g + ' ⋅ 2 = ' + q.antwort;
      if (a % 10 === 0) return '10 % von ' + g + ' = ' + z + ', ' + a + ' % = ' + (a / 10) + ' ⋅ ' + z + ' = ' + q.antwort;
      return a + ' % von ' + g + ' = ' + g + ' : 100 ⋅ ' + a + ' = ' + q.antwort;
    }
    if (p === 'ps') {
      const a = +t[1], g = +t[2], d = ggt(a, g);
      return a + ' von ' + g + ' = ' + a + '/' + g + (d > 1 ? ' = ' + (a / d) + '/' + (g / d) : '') + ' = ' + q.antwort + ' %';
    }
    if (p === 'pr') {
      const n = +t[1];
      if (n === 1) return '1 ist keine Primzahl. Eine Primzahl hat genau zwei Teiler: 1 und sich selbst.';
      if (istPrim(n)) return n + ' hat nur die Teiler 1 und ' + n + ', also ist es eine Primzahl.';
      const d = kleinsterTeiler(n);
      return n + ' = ' + M(d, n / d) + ', also ist es keine Primzahl.';
    }
    if (p === 'tb') {
      const d = +t[1], n = +t[2], s = String(n), qs = s.split('').reduce((x, y) => x + +y, 0);
      const qsText = 'Quersumme ' + s.split('').join(' + ') + ' = ' + qs;
      const r = { 2: 'Durch 2: Die letzte Ziffer ist gerade (0, 2, 4, 6, 8). Bei ' + n + ' ist sie ' + s.slice(-1) + '.',
        5: 'Durch 5: Die letzte Ziffer ist 0 oder 5. Bei ' + n + ' ist sie ' + s.slice(-1) + '.',
        10: 'Durch 10: Die letzte Ziffer ist 0. Bei ' + n + ' ist sie ' + s.slice(-1) + '.',
        3: 'Durch 3: Die Quersumme ist durch 3 teilbar. ' + qsText + '.',
        9: 'Durch 9: Die Quersumme ist durch 9 teilbar. ' + qsText + '.',
        4: 'Durch 4: Die letzten zwei Ziffern sind durch 4 teilbar. Bei ' + n + ' sind es ' + (+s.slice(-2)) + '.',
        6: 'Durch 6: Die Zahl ist durch 2 und durch 3 teilbar. Gerade? ' + (n % 2 === 0 ? 'Ja' : 'Nein') + '. ' + qsText + '.' };
      return r[d] + ' → ' + q.antwort;
    }
    if (EINHEITEN[p]) {
      const x = +t[1], von = t[2], nach = t[3], E = EINHEITEN[p];
      if (E[von] === E[nach]) return '1 ' + einheitName(von, 1) + ' = 1 ' + einheitName(nach, 1) + ', also ' + fz(x) + ' ' + einheitName(von, x) + ' = ' + q.antwort + ' ' + q.einheit;
      if (E[von] > E[nach]) { const f = E[von] / E[nach]; return '1 ' + einheitName(von, 1) + ' = ' + f + ' ' + einheitName(nach, 2) + ', also ' + fz(x) + ' ⋅ ' + f + ' = ' + q.antwort + ' ' + q.einheit; }
      const f = E[nach] / E[von];
      return f + ' ' + einheitName(von, 2) + ' = 1 ' + einheitName(nach, 1) + ', also ' + fz(x) + ' : ' + f + ' = ' + q.antwort + ' ' + q.einheit;
    }
    return label(k, flip);
  }

  // ---------------- Status ----------------
  // none = noch nie, red = zuletzt falsch, orange = noch nicht automatisiert bzw. wackelt, green = sitzt
  // Grün ist «stabil»: erst 2 Fehler hintereinander machen eine grüne Rechnung gelb.
  function istGruen(stat, ziel) {
    if (!stat) return false;
    return ('gruen' in stat) ? !!stat.gruen : stat.streak >= (ziel || 3);
  }
  function wackelt(stat, ziel) {
    return !!(stat && stat.war_gruen && !istGruen(stat, ziel));
  }
  function status(stat, ziel) {
    if (!stat || !stat.attempts) return 'none';
    if (istGruen(stat, ziel)) return 'green';
    if (stat.war_gruen) return (stat.falsch_seit_gruen || 0) > 3 ? 'red' : 'orange';
    if (stat.last_correct === false) return 'red';
    return 'orange';
  }

  // Eine Antwort verbuchen (gleiche Regeln wie in der Datenbank)
  function applyAnswer(stat, correct, fast, ziel) {
    const st = Object.assign({ attempts: 0, correct: 0, fast: 0, streak: 0, gruen: false, war_gruen: false, miss_streak: 0, falsch_seit_gruen: 0 }, stat || {});
    if (!('gruen' in (stat || {})) && stat) { st.gruen = stat.streak >= (ziel || 3); st.war_gruen = st.gruen; }
    st.attempts++; st.correct += correct ? 1 : 0; st.fast += fast ? 1 : 0;
    st.streak = fast ? st.streak + 1 : 0;
    st.miss_streak = fast ? 0 : (st.miss_streak || 0) + 1;
    if (fast && st.streak >= (ziel || 3)) { st.gruen = true; st.war_gruen = true; st.falsch_seit_gruen = 0; }
    if (!correct && st.war_gruen) st.falsch_seit_gruen = (st.falsch_seit_gruen || 0) + 1;
    if (!fast && st.gruen && st.miss_streak >= 2) st.gruen = false;
    st.last_correct = correct;
    return st;
  }

  const STATUS_TEXT = {
    none: 'noch nicht geübt',
    red: 'zuletzt falsch',
    orange: 'noch nicht automatisiert oder wackelt',
    green: 'automatisiert'
  };

  // Farbe für Klassenanteil 0..1 (rot > gelb > grün)
  function shareColor(p) {
    const stops = [[0, [248, 113, 113]], [0.5, [251, 191, 36]], [1, [52, 211, 153]]];
    let a = stops[0], b = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (p >= stops[i][0] && p <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; }
    }
    const t = (p - a[0]) / ((b[0] - a[0]) || 1);
    const c = a[1].map((v, i) => Math.round(v + (b[1][i] - v) * t));
    return 'rgb(' + c.join(',') + ')';
  }

  // ---------------- Zeitlimit ----------------
  // Ist die Rechnung aus einer leichten Reihe (1er, 2er, 5er …)? Gilt nur fürs kleine 1⋅1.
  function istLeicht(k, settings) {
    const s = withDefaults(settings);
    const { reihe, faktor } = parse(k);
    return reihe <= 10 && (s.leichte_reihen.includes(reihe) || s.leichte_reihen.includes(faktor));
  }

  // 1⋅1: Lesezeit + Ziffern ⋅ Tippzeit (+ Zuschläge, − Abzug leichte Reihen), mindestens 1 Sek.
  // Mit Faktor 1 gibt es nichts zu rechnen: keine Zuschläge, dafür der Abzug für die 1er-Reihe.
  // Andere Bereiche: Lesezeit + Zeichen ⋅ Tippzeit + Denkzeit des Bereichs.
  // q: die gestellte Aufgabe (bei Aufgabentypen nötig, sonst wird eine Beispielrechnung genommen)
  function zeitlimit(k, settings, flip, q) {
    const s = withDefaults(settings);
    if (TYP[k]) k = (q && q.konkret) || TYP[k].gen();
    q = question(k, flip);
    // Zeichen zum Tippen; mit Minus- und Komma-Taste kommt das «OK» dazu (kein automatisches Abschicken)
    const zeichen = q.typ === 'janein' ? 1 : q.antwort.length + (tasten(bereichOf(k)) === 'extra' ? 1 : 0);
    let t = s.lesezeit + zeichen * s.tippzeit;
    if (istEinmaleins(k)) {
      const { op, reihe, faktor } = parse(k);
      if (reihe === 1 || faktor === 1) return Math.max(1, Math.round((t - s.abzug_einer) * 10) / 10);
      if (reihe > 10) t += s.zuschlag_gross;
      if (op === 'd') t += s.zuschlag_division;
      if (istLeicht(k, s)) t -= s.abzug_leicht;
    } else {
      const id = bereichOf(k);
      t += +(s.zusatz[id] || 0);
      if ((id === 'quadrat' || id === 'wurzel') && +k.split('-')[1] > 10) t += s.zuschlag_gross;
    }
    return Math.max(1, Math.round(t * 10) / 10);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.Facts = {
    DEFAULT_SETTINGS, DEFAULT_ZUSATZ, KATEGORIEN, BEREICHE, MIXE, withDefaults, key, parse, bereichOf, bereich, istEinmaleins,
    gruppen, bereichFacts, aktiveBereiche, aktiveKategorien, wahlListe, wahl, teile, allFacts,
    question, label, shortText, kachelText, istTyp, zielFor, richtig, zahlAus, tasten, tipp, istLeicht, status, istGruen, wackelt, applyAnswer,
    STATUS_TEXT, shareColor, zeitlimit, fz, escapeHtml
  };
})();
