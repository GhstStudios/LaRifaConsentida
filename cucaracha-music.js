/**
 * La Cucaracha — arreglo fiesta / mariachi (estilo evento Mexico Brainrot)
 * Melodía tradicional (dominio público). Instrumental sintetizado en Web Audio.
 */
window.LaCucarachaSteel = (function () {
  const BPM = 172;
  const BEAT = 60 / BPM;

  const MIDI = {
    C3: 48,
    G2: 43,
    F2: 41,
    E2: 40,
    D2: 38,
    C2: 36,
    G3: 55,
    B3: 59,
    C4: 60,
    D4: 62,
    E4: 64,
    F4: 65,
    G4: 67,
    A4: 69,
    B4: 71,
    C5: 72,
    D5: 74,
    E5: 76,
  };

  /** Melodía principal — La Cucaracha (corridos, en negras ≈ 0.5 beat) */
  const MELODIA = [
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.F4, d: 0.5 },
    { m: MIDI.E4, d: 0.5 },
    { m: MIDI.F4, d: 0.5 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.C5, d: 0.75 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.E4, d: 0.5 },
    { m: MIDI.F4, d: 0.5 },
    { m: MIDI.E4, d: 0.5 },
    { m: MIDI.D4, d: 0.5 },
    { m: MIDI.C4, d: 1.0 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.F4, d: 0.5 },
    { m: MIDI.E4, d: 0.5 },
    { m: MIDI.F4, d: 0.5 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.C5, d: 0.75 },
    { m: MIDI.G4, d: 0.5 },
    { m: MIDI.E4, d: 0.5 },
    { m: MIDI.F4, d: 0.5 },
    { m: MIDI.E4, d: 0.5 },
    { m: MIDI.D4, d: 0.5 },
    { m: MIDI.C4, d: 1.25 },
  ];

  const BASS_LINE = [
    { m: MIDI.C3, beat: 0 },
    { m: MIDI.C3, beat: 2 },
    { m: MIDI.G2, beat: 4 },
    { m: MIDI.G2, beat: 6 },
    { m: MIDI.C3, beat: 8 },
    { m: MIDI.C3, beat: 10 },
    { m: MIDI.G2, beat: 12 },
    { m: MIDI.C3, beat: 14 },
  ];

  const CHORDS = [
    { beat: 0, notes: [MIDI.C4, MIDI.E4, MIDI.G4] },
    { beat: 2, notes: [MIDI.C4, MIDI.E4, MIDI.G4] },
    { beat: 4, notes: [MIDI.G3, MIDI.B3, MIDI.D4] },
    { beat: 6, notes: [MIDI.G3, MIDI.B3, MIDI.D4] },
    { beat: 8, notes: [MIDI.C4, MIDI.E4, MIDI.G4] },
    { beat: 10, notes: [MIDI.C4, MIDI.E4, MIDI.G4] },
    { beat: 12, notes: [MIDI.G3, MIDI.B3, MIDI.D4] },
    { beat: 14, notes: [MIDI.C4, MIDI.E4, MIDI.G4] },
  ];

  let ctx = null;
  let master = null;
  let comp = null;
  let reverb = null;
  let activo = false;
  let gen = 0;
  let loopBeats = 16;
  let loopTimer = null;
  let primeraVuelta = true;

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function duracionMelodiaBeats() {
    return MELODIA.reduce((s, n) => s + n.d, 0);
  }

  function getLoopBeats() {
    return Math.max(16, Math.ceil(duracionMelodiaBeats()));
  }

  function crearContexto() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      master = ctx.createGain();
      master.gain.value = 0.55;

      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -22;
      comp.knee.value = 12;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.006;
      comp.release.value = 0.18;

      try {
        reverb = ctx.createConvolver();
        const len = Math.floor(ctx.sampleRate * 0.6);
        const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = impulse.getChannelData(ch);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
          }
        }
        reverb.buffer = impulse;
        const revGain = ctx.createGain();
        revGain.gain.value = 0.12;
        reverb.connect(revGain);
        revGain.connect(master);
      } catch {
        reverb = null;
      }

      master.connect(comp);
      comp.connect(ctx.destination);
    }
    return ctx;
  }

  async function despertarAudio() {
    if (!crearContexto()) return false;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    return ctx.state === "running";
  }

  function conectar(dest) {
    const g = ctx.createGain();
    g.connect(dest);
    if (reverb) g.connect(reverb);
    return g;
  }

  function env(gain, t0, t1, peak, attack = 0.008, release = 0.06) {
    const p = Math.max(peak, 0.001);
    const tA = t0 + attack;
    const tR = Math.max(tA + 0.002, t1 - release);
    gain.gain.cancelScheduledValues(t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(p, tA);
    gain.gain.linearRampToValueAtTime(0.0001, tR);
  }

  function trompeta(freq, t0, dur, vol = 0.11, detune = 0) {
    const g = conectar(master);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = Math.min(4200, freq * 2.8);
    f.Q.value = 2.2;

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sawtooth";
    o2.type = "square";
    o1.frequency.value = freq;
    o2.frequency.value = freq * 0.995;
    o1.detune.value = detune;
    o2.detune.value = detune + 8;

    const og = ctx.createGain();
    env(og, t0, t0 + dur, vol, 0.012, 0.04);

    o1.connect(f);
    o2.connect(f);
    f.connect(og);
    og.connect(g);

    o1.start(t0);
    o2.start(t0);
    o1.stop(t0 + dur + 0.08);
    o2.stop(t0 + dur + 0.08);
  }

  function trompetaStaccato(freq, t0, vol = 0.13) {
    trompeta(freq, t0, BEAT * 0.42, vol);
  }

  function guitarronHit(freq, t0, vol = 0.2) {
    const g = conectar(master);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq * 1.02, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 0.88, t0 + 0.08);
    const og = ctx.createGain();
    env(og, t0, t0 + BEAT * 0.85, vol, 0.005, 0.12);
    o.connect(og);
    og.connect(g);
    o.start(t0);
    o.stop(t0 + BEAT * 0.9);
  }

  function vihuelaPluck(freq, t0, vol = 0.06) {
    const g = conectar(master);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 2800;
    const og = ctx.createGain();
    env(og, t0, t0 + 0.14, vol, 0.002, 0.08);
    o.connect(f);
    f.connect(og);
    og.connect(g);
    o.start(t0);
    o.stop(t0 + 0.16);
  }

  function maraca(t0, vol = 0.045) {
    const g = conectar(master);
    const bufferSize = ctx.sampleRate * 0.06;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 5200;
    f.Q.value = 0.9;
    const og = ctx.createGain();
    og.gain.setValueAtTime(vol, t0);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    src.connect(f);
    f.connect(og);
    og.connect(g);
    src.start(t0);
    src.stop(t0 + 0.06);
  }

  function tarola(t0, vol = 0.09) {
    const g = conectar(master);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(180, t0);
    o.frequency.exponentialRampToValueAtTime(80, t0 + 0.04);
    const og = ctx.createGain();
    env(og, t0, t0 + 0.12, vol, 0.001, 0.05);
    o.connect(og);
    og.connect(g);
    o.start(t0);
    o.stop(t0 + 0.13);
  }

  function programarArranque(tStart, g) {
    if (!ctx || !activo || g !== gen) return;

    const ahora = ctx.currentTime;
    const inicio = Math.max(tStart, ahora + 0.05);

    try {
    loopBeats = getLoopBeats();
    const loopDur = loopBeats * BEAT;

    // —— Percusión (toda la vuelta) ——
    for (let b = 0; b < loopBeats; b += 0.5) {
      const t = inicio + b * BEAT;
      maraca(t, b % 1 === 0 ? 0.05 : 0.038);
      if (b % 1 === 0) tarola(t);
    }

    // —— Bajo / guitarrón ——
    BASS_LINE.forEach(({ m, beat }) => {
      if (beat < loopBeats) guitarronHit(midiToHz(m), inicio + beat * BEAT, 0.22);
    });

    // —— Vihuela (arpegio rápido por acorde) ——
    CHORDS.forEach(({ beat, notes }) => {
      if (beat >= loopBeats) return;
      notes.forEach((note, i) => {
        vihuelaPluck(midiToHz(note), inicio + beat * BEAT + i * 0.07, 0.055);
        vihuelaPluck(midiToHz(note + 12), inicio + beat * BEAT + 0.22 + i * 0.05, 0.035);
      });
    });

    const introOffset = primeraVuelta ? 0.5 * BEAT : 0;

    if (primeraVuelta) {
      const fanf = [MIDI.C5, MIDI.E5, MIDI.G5, MIDI.C5];
      fanf.forEach((note, i) => {
        trompeta(midiToHz(note), inicio + i * 0.1, 0.12, 0.11, i * 3);
      });
      primeraVuelta = false;
    }

    // —— Trompetas: melodía + tercera armonía ——
    let cursor = 0;
    MELODIA.forEach(({ m, d }) => {
      const t = inicio + introOffset + cursor * BEAT;
      const hz = midiToHz(m);
      trompetaStaccato(hz, t, 0.15);
      if (m > 52) trompetaStaccato(midiToHz(m - 4), t + 0.018, 0.08);
      if (m >= MIDI.C5) trompeta(hz * 2, t, BEAT * 0.32, 0.045, 6);
      cursor += d;
    });

    loopTimer = setTimeout(() => {
      if (activo && g === gen) programarArranque(ctx.currentTime + 0.02, g);
    }, loopDur * 1000 - 80);
    } catch (err) {
      console.error("La Cucaracha — error al programar audio:", err);
    }
  }

  async function iniciar() {
    const listo = await despertarAudio();
    if (!listo) return false;

    activo = true;
    primeraVuelta = true;
    gen += 1;
    const g = gen;
    if (loopTimer) clearTimeout(loopTimer);
    programarArranque(ctx.currentTime + 0.1, g);
    return true;
  }

  function detener() {
    activo = false;
    primeraVuelta = true;
    gen += 1;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
  }

  function setVolumen(v) {
    if (master) master.gain.value = Math.max(0, Math.min(1, v));
  }

  function estaActivo() {
    return activo;
  }

  return {
    iniciar,
    detener,
    setVolumen,
    estaActivo,
    get activo() {
      return activo;
    },
    get bpm() {
      return BPM;
    },
  };
})();
