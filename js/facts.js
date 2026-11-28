// Gemeinsame Logik für Stufen, Rechnungen, Status und Farben
//
// Schlüssel einer Rechnung (Reihe r, Faktor f):
//   m-7-3   7 ⋅ 3 = ?            Stufe 1 (Reihe bis 10) bzw. Stufe 3 (Reihe 11 bis 20)
//   d-7-3   21 : 7 = ? oder 21 : 3 = ?   Stufe 2 bzw. Stufe 4
// «flip» dreht die Aufgabe: 3 ⋅ 7 statt 7 ⋅ 3, bzw. 21 : 3 = 7 statt 21 : 7 = 3.
(function () {
  const DEFAULT_SETTINGS = {
    stufen: [1, 2, 3, 4],
    reihen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    lesezeit: 1,           // Sekunden zum Lesen der Aufgabe
    tippzeit: 1,           // Sekunden pro Ziffer des Resultats
    zuschlag_gross: 2,     // zusätzliche Sekunden beim grossen 1⋅1 (Stufen 3 und 4)
    zuschlag_division: 0,  // zusätzliche Sekunden bei Divisionen (Stufen 2 und 4)
    leichte_reihen: [2, 5], // Merkreihen, die schneller gehen sollen (nur kleines 1⋅1)
    abzug_leicht: 0.5,     // so viele Sekunden weniger bei leichten Reihen
    abzug_einer: 1,        // Faktor 1 (1 ⋅ 7, 7 : 1, 7 : 7): so viele Sekunden weniger, ohne Zuschläge
    ziel: 3,
    aufgaben_pro_runde: 20
  };

  const STUFEN = [
    { n: 1, name: 'Kleines 1⋅1', beispiel: '7 ⋅ 3 = ?', op: 'm', gross: false },
    { n: 2, name: 'Kleines 1⋅1 dividieren', beispiel: '21 : 7 = ?', op: 'd', gross: false },
    { n: 3, name: 'Grosses 1⋅1', beispiel: '17 ⋅ 8 = ?', op: 'm', gross: true },
    { n: 4, name: 'Grosses 1⋅1 dividieren', beispiel: '136 : 17 = ?', op: 'd', gross: true }
  ];

  function withDefaults(s) {
    const out = Object.assign({}, DEFAULT_SETTINGS, s || {});
    out.stufen = [1, 2, 3, 4]; // alle Stufen sind immer offen, die Schüler:innen wählen selbst
    out.reihen = (out.reihen || []).map(Number);
    out.leichte_reihen = (out.leichte_reihen || []).map(Number);
    return out;
  }

  function key(op, reihe, faktor) { return op + '-' + reihe + '-' + faktor; }

  function parse(k) {
    const [op, r, f] = k.split('-');
    return { op, reihe: +r, faktor: +f };
  }

  function stufeOf(k) {
    const x = parse(k);
    return (x.op === 'm' ? 1 : 2) + (x.reihe > 10 ? 2 : 0);
  }

  function stufeFacts(settings, n) {
    const s = withDefaults(settings);
    if (!s.stufen.includes(n)) return [];
    const st = STUFEN[n - 1];
    const reihen = s.reihen.filter(r => (st.gross ? r > 10 : r <= 10));
    const list = [];
    for (const r of reihen) for (let f = 1; f <= 10; f++) list.push(key(st.op, r, f));
    return list;
  }

  function allFacts(settings) {
    return [1, 2, 3, 4].flatMap(n => stufeFacts(settings, n));
  }

  function activeStufen(settings) {
    return STUFEN.filter(st => stufeFacts(settings, st.n).length > 0);
  }

  // Text der Aufgabe und richtige Lösung
  function question(k, flip) {
    const { op, reihe, faktor } = parse(k);
    const p = reihe * faktor;
    if (op === 'm') return { text: flip ? faktor + ' ⋅ ' + reihe : reihe + ' ⋅ ' + faktor, answer: p };
    return flip ? { text: p + ' : ' + faktor, answer: reihe } : { text: p + ' : ' + reihe, answer: faktor };
  }

  function label(k, flip) {
    const q = question(k, flip);
    return q.text + ' = ' + q.answer;
  }

  function shortText(k) { return question(k).text; }

  // Rechentipp für den Offline-Modus: zeigt einen Weg zum Resultat
  function tipp(k, flip) {
    const { op, reihe, faktor } = parse(k);
    const p = reihe * faktor;
    if (op === 'd') {
      const div = flip ? faktor : reihe, erg = flip ? reihe : faktor;
      return 'Welche Zahl mal ' + div + ' gibt ' + p + '? ' + tipp('m-' + div + '-' + erg, false).replace(/^Tipp: /, '') ;
    }
    // so wie die Aufgabe angezeigt wurde: a ⋅ b
    const a = flip ? faktor : reihe, b = flip ? reihe : faktor;
    const M = (x, y) => x + ' ⋅ ' + y;
    // grosses 1⋅1: die Zahl über 10 zerlegen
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

  // Status einer Rechnung für eine Person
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

  // Anteil automatisiert in einer Stufe (0..1); statsMap: fact -> stat
  function stufeShare(settings, statsMap, n) {
    const s = withDefaults(settings);
    const facts = stufeFacts(s, n);
    if (!facts.length) return 0;
    return facts.filter(k => status(statsMap[k], s.ziel) === 'green').length / facts.length;
  }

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

  // Ist die Rechnung aus einer leichten Reihe (1er, 2er, 5er …)? Gilt nur fürs kleine 1⋅1.
  function istLeicht(k, settings) {
    const s = withDefaults(settings);
    const { reihe, faktor } = parse(k);
    return reihe <= 10 && (s.leichte_reihen.includes(reihe) || s.leichte_reihen.includes(faktor));
  }

  // Zeitlimit = Lesezeit + Ziffern des Resultats ⋅ Tippzeit (+ Zuschläge, - Abzug leichte Reihen), mindestens 1 Sek.
  // Mit Faktor 1 gibt es nichts zu rechnen: keine Zuschläge, dafür der Abzug für die 1er-Reihe.
  function zeitlimit(k, settings, flip) {
    const s = withDefaults(settings);
    const stufe = stufeOf(k);
    const digits = String(question(k, flip).answer).length;
    let t = s.lesezeit + digits * s.tippzeit;
    const { reihe, faktor } = parse(k);
    if (reihe === 1 || faktor === 1) return Math.max(1, Math.round((t - s.abzug_einer) * 10) / 10);
    if (stufe >= 3) t += s.zuschlag_gross;
    if (stufe === 2 || stufe === 4) t += s.zuschlag_division;
    if (istLeicht(k, s)) t -= s.abzug_leicht;
    return Math.max(1, Math.round(t * 10) / 10);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.Facts = {
    DEFAULT_SETTINGS, STUFEN, withDefaults, key, parse, stufeOf, stufeFacts, allFacts, activeStufen,
    question, label, shortText, tipp, istLeicht, status, istGruen, wackelt, applyAnswer, STATUS_TEXT, stufeShare, shareColor, zeitlimit, escapeHtml
  };
})();
