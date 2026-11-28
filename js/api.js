// Datenzugriff: Supabase oder Demo-Modus (localStorage)
(function () {
  const cfg = window.APP_CONFIG || {};
  const DEMO = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;

  // ------------------------------------------------------------------
  // Demo-Modus
  // ------------------------------------------------------------------
  const DEMO_KEY = 'einmaleins-demo-v11';
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  function uid() { return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36); }
  function code() { let c = ''; for (let i = 0; i < 6; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]; return c; }

  function seed() {
    const classId = uid();
    const db = { classes: [], students: [], fact_stats: [], sessions: [] };
    db.classes.push({
      id: classId, name: 'Demo-Klasse', created_at: new Date().toISOString(),
      settings: Object.assign({}, Facts.DEFAULT_SETTINGS, { reihen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20], bereiche: ['k_mal', 'k_div', 'g_mal', 'g_div', 'quadrat', 'wurzel', 'neg_plus', 'prozent', 'prim', 'laenge'] })
    });
    const names = ['Alina', 'Ben', 'Chiara', 'Dario', 'Elif', 'Finn', 'Gianna', 'Hamza'];
    names.forEach((n, i) => {
      const s = { id: uid(), class_id: classId, nickname: n, code: i === 0 ? 'DEMO01' : code(), created_at: new Date().toISOString(), last_active: null };
      db.students.push(s);
      if (i === 0) return; // DEMO01 startet leer zum Ausprobieren (inkl. Avatar)
      const A = Kanal.AVATAR_OPTIONEN, pick = arr => arr[Math.floor(Math.random() * arr.length)];
      s.avatar = { haut: pick(A.haut), frisur: pick(A.frisur), haar: pick(A.haar), farbe: pick(A.farbe), brille: Math.random() < .3 };
      s.kanal = {};
      const skill = 0.35 + Math.random() * 0.6;
      const days = Math.floor(Math.random() * 6);
      s.last_active = new Date(Date.now() - days * 864e5).toISOString();
      for (const k of Facts.allFacts(db.classes[0].settings)) {
        const ein = Facts.istEinmaleins(k);
        const { reihe, faktor } = ein ? Facts.parse(k) : { reihe: 0, faktor: 0 };
        const stufe = ein ? Facts.bereich(Facts.bereichOf(k)).legacy : 3;
        if (!ein && Math.random() < 0.5) continue;
        // schwächere Schüler:innen sind noch nicht bei den oberen Stufen
        if (stufe >= 3 && skill < 0.6) continue;
        if (stufe === 4 && skill < 0.8) continue;
        let diff = 0.1;
        if ([6, 7, 8, 9].includes(reihe) && [6, 7, 8, 9].includes(faktor)) diff = 0.5;
        else if ([6, 7, 8, 9].includes(reihe) || [6, 7, 8, 9].includes(faktor)) diff = 0.3;
        if ([1, 2, 5, 10].includes(reihe) || [1, 2, 10].includes(faktor)) diff = Math.max(0, diff - 0.3);
        diff += [0, 0, 0.15, 0.35, 0.5][stufe];
        const p = Math.max(0.05, Math.min(0.98, skill - diff + 0.4));
        const attempts = 2 + Math.floor(Math.random() * 6);
        const correct = Math.round(attempts * p);
        const fastN = Math.max(0, correct - Math.floor(Math.random() * 2));
        const lastCorrect = Math.random() < p;
        const streak = lastCorrect ? (Math.random() < p ? 3 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 3)) : 0;
        const gruen = streak >= 3;
        const warGruen = gruen || Math.random() < 0.15;
        db.fact_stats.push({ student_id: s.id, fact: k, attempts, correct, fast: fastN, streak, last_correct: lastCorrect, last_ms: 1000 + Math.floor(Math.random() * 3000), last_seen: s.last_active,
          gruen, war_gruen: warGruen, miss_streak: gruen ? 0 : 1 + Math.floor(Math.random() * 2), falsch_seit_gruen: warGruen && !gruen ? 1 + Math.floor(Math.random() * 2) : 0 });
      }
      const rounds = 2 + Math.floor(Math.random() * 10);
      for (let r = 0; r < rounds; r++) {
        db.sessions.push({ id: uid(), student_id: s.id, started_at: new Date(Date.now() - r * 864e5).toISOString(), aufgaben: 20, richtig: 12 + Math.floor(Math.random() * 9), schnell: 8 + Math.floor(Math.random() * 10) });
      }
    });
    return db;
  }

  function load() {
    let db = null;
    try { db = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch (e) { db = null; }
    if (!db) { db = seed(); save(db); }
    return db;
  }
  function save(db) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch (e) { /* ignorieren */ } }

  const demo = {
    async studentLogin(c) {
      const db = load();
      const s = db.students.find(x => x.code === String(c).trim().toUpperCase());
      if (!s) return null;
      const cl = db.classes.find(x => x.id === s.class_id);
      s.last_active = new Date().toISOString(); save(db);
      return { nickname: s.nickname, class_name: cl.name, settings: cl.settings, avatar: s.avatar || null, kanal: s.kanal || {} };
    },
    async studentSessions(c) {
      const db = load();
      const s = db.students.find(x => x.code === String(c).trim().toUpperCase());
      if (!s) return [];
      return db.sessions.filter(x => x.student_id === s.id).map(x => ({ started_at: x.started_at, aufgaben: x.aufgaben }));
    },
    async studentSaveProfile(c, avatar, kanal) {
      const db = load();
      const s = db.students.find(x => x.code === String(c).trim().toUpperCase());
      if (!s) return false;
      if (avatar) s.avatar = avatar;
      if (kanal) s.kanal = kanal;
      save(db); return true;
    },
    async studentStats(c) {
      const db = load();
      const s = db.students.find(x => x.code === String(c).trim().toUpperCase());
      if (!s) return [];
      return db.fact_stats.filter(f => f.student_id === s.id);
    },
    async studentSubmit(c, results) {
      const db = load();
      const s = db.students.find(x => x.code === String(c).trim().toUpperCase());
      if (!s) throw new Error('Unbekannter Code');
      const cl = db.classes.find(x => x.id === s.class_id);
      let n = 0, ok = 0, fast = 0;
      for (const r of results) {
        const lim = Facts.istEinmaleins(r.fact) ? Facts.zeitlimit(r.fact, cl.settings, !!r.flip) : Math.min(60, Math.max(1, +r.limit || 5));
        const isFast = !!r.correct && r.ms <= lim * 1000;
        const idx = db.fact_stats.findIndex(x => x.student_id === s.id && x.fact === r.fact);
        const neu = Facts.applyAnswer(idx >= 0 ? db.fact_stats[idx] : null, !!r.correct, isFast, Facts.zielFor(r.fact, cl.settings));
        Object.assign(neu, { student_id: s.id, fact: r.fact, last_ms: r.ms, last_seen: new Date().toISOString() });
        if (idx >= 0) db.fact_stats[idx] = neu; else db.fact_stats.push(neu);
        n++; ok += r.correct ? 1 : 0; fast += isFast ? 1 : 0;
      }
      db.sessions.push({ id: uid(), student_id: s.id, started_at: new Date().toISOString(), aufgaben: n, richtig: ok, schnell: fast });
      s.last_active = new Date().toISOString();
      save(db);
      return { aufgaben: n, richtig: ok, schnell: fast };
    },

    // Lehrperson
    async getUser() { return sessionStorage.getItem('demo-teacher') ? { email: 'demo@schule.ch' } : null; },
    async signIn() { sessionStorage.setItem('demo-teacher', '1'); return { email: 'demo@schule.ch' }; },
    async signUp() { return demo.signIn(); },
    async signOut() { sessionStorage.removeItem('demo-teacher'); },
    async listClasses() { return load().classes.slice().sort((a, b) => a.name.localeCompare(b.name)); },
    async createClass(name) {
      const db = load();
      const c = { id: uid(), name, settings: Object.assign({}, Facts.DEFAULT_SETTINGS), created_at: new Date().toISOString() };
      db.classes.push(c); save(db); return c;
    },
    async updateClass(id, patch) {
      const db = load(); const c = db.classes.find(x => x.id === id);
      Object.assign(c, patch); save(db); return c;
    },
    async deleteClass(id) {
      const db = load();
      const ids = db.students.filter(s => s.class_id === id).map(s => s.id);
      db.classes = db.classes.filter(c => c.id !== id);
      db.students = db.students.filter(s => s.class_id !== id);
      db.fact_stats = db.fact_stats.filter(f => !ids.includes(f.student_id));
      db.sessions = db.sessions.filter(f => !ids.includes(f.student_id));
      save(db);
    },
    async listStudents(classId) { return load().students.filter(s => s.class_id === classId).sort((a, b) => a.nickname.localeCompare(b.nickname)); },
    async addStudents(classId, names) {
      const db = load();
      for (const n of names) db.students.push({ id: uid(), class_id: classId, nickname: n, code: code(), created_at: new Date().toISOString(), last_active: null });
      save(db);
    },
    async renameStudent(id, nickname) { const db = load(); db.students.find(s => s.id === id).nickname = nickname; save(db); },
    async deleteStudent(id) {
      const db = load();
      db.students = db.students.filter(s => s.id !== id);
      db.fact_stats = db.fact_stats.filter(f => f.student_id !== id);
      db.sessions = db.sessions.filter(f => f.student_id !== id);
      save(db);
    },
    async resetStudent(id) {
      const db = load();
      db.fact_stats = db.fact_stats.filter(f => f.student_id !== id);
      db.sessions = db.sessions.filter(f => f.student_id !== id);
      save(db);
    },
    async classStats(ids) { return load().fact_stats.filter(f => ids.includes(f.student_id)); },
    async classSessions(ids) { return load().sessions.filter(f => ids.includes(f.student_id)); },
    resetDemo() { localStorage.removeItem(DEMO_KEY); }
  };

  // ------------------------------------------------------------------
  // Supabase
  // ------------------------------------------------------------------
  let sb = null;
  function client() {
    if (!sb) sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    return sb;
  }
  function check({ data, error }) { if (error) throw new Error(error.message); return data; }

  // PostgREST liefert max. 1000 Zeilen pro Anfrage, darum seitenweise laden
  async function fetchAll(build) {
    const size = 1000; let from = 0; const all = [];
    for (;;) {
      const rows = check(await build().range(from, from + size - 1));
      all.push(...rows);
      if (rows.length < size) break;
      from += size;
    }
    return all;
  }

  const remote = {
    async studentLogin(c) { return check(await client().rpc('student_login', { p_code: c })); },
    async studentStats(c) { return check(await client().rpc('student_stats', { p_code: c })) || []; },
    async studentSubmit(c, results) { return check(await client().rpc('student_submit', { p_code: c, p_results: results })); },
    async studentSessions(c) { return check(await client().rpc('student_sessions', { p_code: c })) || []; },
    async studentSaveProfile(c, avatar, kanal) { return check(await client().rpc('student_save_profile', { p_code: c, p_avatar: avatar || null, p_kanal: kanal || null })); },

    async getUser() { const { data } = await client().auth.getUser(); return data.user || null; },
    async signIn(email, password) { return check(await client().auth.signInWithPassword({ email, password })).user; },
    async signUp(email, password) {
      const data = check(await client().auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } }));
      return data.session ? data.user : null; // null = E-Mail-Bestätigung nötig
    },
    async signOut() { await client().auth.signOut(); },
    async listClasses() { return check(await client().from('classes').select('*').order('name')); },
    async createClass(name) { return check(await client().from('classes').insert({ name }).select().single()); },
    async updateClass(id, patch) { return check(await client().from('classes').update(patch).eq('id', id).select().single()); },
    async deleteClass(id) { check(await client().from('classes').delete().eq('id', id)); },
    async listStudents(classId) { return check(await client().from('students').select('*').eq('class_id', classId).order('nickname')); },
    async addStudents(classId, names) {
      // Bei der sehr seltenen Code-Kollision einfach nochmals versuchen
      for (const n of names) {
        for (let tries = 0; tries < 5; tries++) {
          const { error } = await client().from('students').insert({ class_id: classId, nickname: n });
          if (!error) break;
          if (!/duplicate|unique/i.test(error.message) || tries === 4) throw new Error(error.message);
        }
      }
    },
    async renameStudent(id, nickname) { check(await client().from('students').update({ nickname }).eq('id', id)); },
    async deleteStudent(id) { check(await client().from('students').delete().eq('id', id)); },
    async resetStudent(id) {
      check(await client().from('fact_stats').delete().eq('student_id', id));
      check(await client().from('sessions').delete().eq('student_id', id));
    },
    async classStats(ids) {
      if (!ids.length) return [];
      return fetchAll(() => client().from('fact_stats').select('*').in('student_id', ids).order('student_id').order('fact'));
    },
    async classSessions(ids) {
      if (!ids.length) return [];
      return fetchAll(() => client().from('sessions').select('student_id,started_at,aufgaben,richtig,schnell').in('student_id', ids).order('id'));
    }
  };

  window.API = Object.assign({ DEMO }, DEMO ? demo : remote);
})();
