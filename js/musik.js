// Ruhige Ambient-Musik, im Browser erzeugt (keine Dateien, keine Urheberrechte).
// Weiche Flächen-Akkorde plus leise Glocken-Töne. Oder eine eigene Musikdatei in Schleife.
(function () {
  let ctx = null, master = null, timers = [], audioEl = null, running = false, vol = 0.5;

  const AKKORDE = [
    [48, 55, 59, 64, 71],  // Cmaj7
    [45, 52, 55, 60, 67],  // Am7
    [41, 48, 52, 57, 64],  // Fmaj7
    [43, 50, 55, 59, 66]   // G6
  ];
  const PENTA = [72, 74, 76, 79, 81, 84, 86, 88];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.3;
    const delay = ctx.createDelay(2);
    delay.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    delay.connect(fb); fb.connect(delay);
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    delay.connect(wet); wet.connect(lp);
    lp.connect(master); master.connect(ctx.destination);
    ctx._in = lp; ctx._delay = delay;
  }

  function ton(freq, start, dauer, laut, typ) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = typ; o.frequency.value = freq;
    o.detune.value = (Math.random() - 0.5) * 8;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(laut, start + Math.min(2.2, dauer / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    o.connect(g); g.connect(ctx._in); g.connect(ctx._delay);
    o.start(start); o.stop(start + dauer + 0.1);
  }

  let schritt = 0;
  function akkord() {
    const t = ctx.currentTime + 0.05;
    const a = AKKORDE[schritt % AKKORDE.length];
    schritt++;
    a.forEach(m => { ton(hz(m), t, 9, 0.045, 'sine'); ton(hz(m) * 1.003, t, 9, 0.02, 'triangle'); });
    ton(hz(a[0] - 12), t, 9, 0.05, 'sine'); // Bass
    // leise Glocken
    for (let i = 0; i < 4; i++) {
      if (Math.random() < 0.65) ton(hz(PENTA[Math.floor(Math.random() * PENTA.length)]), t + 1 + i * 1.7 + Math.random() * 0.4, 3, 0.025, 'sine');
    }
  }

  function startGenerator() {
    if (!ctx) setup();
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(vol * 0.9, ctx.currentTime, 1.2);
    akkord();
    timers.push(setInterval(akkord, 8000));
  }

  function stopGenerator() {
    timers.forEach(clearInterval); timers = [];
    if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
  }

  window.Musik = {
    // quelle: null = eingebaute Ambient-Musik, sonst eine Datei (File)
    start(datei) {
      this.stop();
      running = true;
      if (datei) {
        audioEl = new Audio(URL.createObjectURL(datei));
        audioEl.loop = true; audioEl.volume = vol;
        audioEl.play().catch(() => {});
      } else {
        startGenerator();
      }
    },
    stop() {
      running = false;
      stopGenerator();
      if (audioEl) { audioEl.pause(); URL.revokeObjectURL(audioEl.src); audioEl = null; }
    },
    lautstaerke(v) {
      vol = v;
      if (audioEl) audioEl.volume = v;
      if (ctx && master && running && !audioEl) master.gain.setTargetAtTime(v * 0.9, ctx.currentTime, 0.2);
    },
    get laeuft() { return running; }
  };
})();
