/* La Rifa Consentida — música + fiesta (un solo archivo para file://) */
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

/**
 * Control de fiesta: música La Cucaracha + bailarines (mismo archivo).
 */
(function () {
  const btn = document.getElementById("btn-fiesta");
  const stage = document.getElementById("cucaracha-stage");

  function getMusica() {
    return window.LaCucarachaSteel;
  }

  function musicaActiva() {
    const m = getMusica();
    if (!m) return false;
    return typeof m.estaActivo === "function" ? m.estaActivo() : !!m.activo;
  }

  function setBotonActivo(on) {
    if (!btn) return;
    btn.classList.toggle("btn-fiesta--on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.title = on ? "Pausar música La Cucaracha" : "Activar música La Cucaracha";
  }

  async function iniciarMusica() {
    const musica = getMusica();
    if (!musica) {
      console.error("Motor de música no disponible");
      alert(
        "No se pudo iniciar el audio. Usa Chrome o Edge, recarga con Ctrl+F5 y vuelve a pulsar Fiesta."
      );
      return false;
    }

    try {
      musica.setVolumen(0.58);
      const ok = await musica.iniciar();
      if (ok) stage?.classList.add("cucaracha-stage--fiesta");
      return !!ok;
    } catch (err) {
      console.error("Error al iniciar música:", err);
      alert("No se pudo reproducir el audio. Prueba otro navegador (Chrome o Edge).");
      return false;
    }
  }

  function pausarMusica() {
    getMusica()?.detener();
    stage?.classList.remove("cucaracha-stage--fiesta");
    setBotonActivo(false);
  }

  async function toggleMusica() {
    if (musicaActiva()) {
      pausarMusica();
      return;
    }
    const ok = await iniciarMusica();
    setBotonActivo(ok);
  }

  function initFiestaUI() {
    if (!btn) {
      console.warn("Botón #btn-fiesta no encontrado en el HTML");
      return;
    }

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMusica();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && musicaActiva()) pausarMusica();
    });

    renderCucarachas();
  }

  /** Cucaracha estilo fiesta / brainrot — detalle alto, variantes de expresión */
  function svgCucaracha(index) {
    const uid = `c${index}`;
    const wink = index % 3 === 1;
    const starEyes = index % 3 === 2;
    const tongue = index % 2 === 0;

    return `
      <svg class="cucaracha-svg" viewBox="0 0 140 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}-shell" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#3d3d42"/>
            <stop offset="35%" stop-color="#1a1a1f"/>
            <stop offset="100%" stop-color="#0d0d10"/>
          </linearGradient>
          <linearGradient id="${uid}-belly" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stop-color="#2f2f35"/>
            <stop offset="100%" stop-color="#121216"/>
          </linearGradient>
          <linearGradient id="${uid}-shine" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fff" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
          </linearGradient>
          <radialGradient id="${uid}-eye" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#e8f4ff"/>
            <stop offset="100%" stop-color="#7eb8ff"/>
          </radialGradient>
          <linearGradient id="${uid}-hat" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff4d6d"/>
            <stop offset="50%" stop-color="#c41e3a"/>
            <stop offset="100%" stop-color="#7f1028"/>
          </linearGradient>
          <linearGradient id="${uid}-gold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#f5e6a8"/>
            <stop offset="50%" stop-color="#d4a853"/>
            <stop offset="100%" stop-color="#a67c00"/>
          </linearGradient>
          <linearGradient id="${uid}-maraca" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffe566"/>
            <stop offset="40%" stop-color="#e8b923"/>
            <stop offset="100%" stop-color="#b8860b"/>
          </linearGradient>
        </defs>

        <g class="cuca-grupo">
          <ellipse class="cuca-sombra-piso" cx="70" cy="152" rx="38" ry="7" fill="#000" opacity="0.4"/>
          <g class="cuca-sparkles" opacity="0.9">
            <text x="18" y="42" font-size="14" class="sparkle">✦</text>
            <text x="118" y="55" font-size="11" class="sparkle sparkle--delay">★</text>
            <text x="108" y="118" font-size="13" class="sparkle sparkle--delay2">✦</text>
          </g>
          <g class="cuca-patas" stroke-linecap="round" stroke-linejoin="round">
            <path d="M42 108 L28 132 L24 138" fill="none" stroke="#0a0a0c" stroke-width="5"/>
            <path d="M42 108 L28 132" fill="none" stroke="url(#${uid}-shell)" stroke-width="3.5"/>
            <path d="M52 112 L40 136 L36 142" fill="none" stroke="#0a0a0c" stroke-width="5"/>
            <path d="M52 112 L40 136" fill="none" stroke="url(#${uid}-shell)" stroke-width="3.5"/>
            <path d="M88 112 L100 136 L104 142" fill="none" stroke="#0a0a0c" stroke-width="5"/>
            <path d="M88 112 L100 136" fill="none" stroke="url(#${uid}-shell)" stroke-width="3.5"/>
            <path d="M98 108 L112 132 L116 138" fill="none" stroke="#0a0a0c" stroke-width="5"/>
            <path d="M98 108 L112 132" fill="none" stroke="url(#${uid}-shell)" stroke-width="3.5"/>
            <ellipse cx="24" cy="139" rx="5" ry="3" fill="#111"/>
            <ellipse cx="36" cy="143" rx="5" ry="3" fill="#111"/>
            <ellipse cx="104" cy="143" rx="5" ry="3" fill="#111"/>
            <ellipse cx="116" cy="139" rx="5" ry="3" fill="#111"/>
          </g>
          <g class="cuca-alas">
            <ellipse cx="70" cy="88" rx="42" ry="36" fill="#0a0a0c"/>
            <ellipse cx="70" cy="86" rx="38" ry="32" fill="url(#${uid}-shell)"/>
            <ellipse cx="58" cy="78" rx="14" ry="20" fill="url(#${uid}-shine)" opacity="0.5"/>
            <path d="M48 72 Q70 58 92 72" fill="none" stroke="#4a4a52" stroke-width="2" opacity="0.6"/>
            <path d="M52 88 Q70 95 88 88" fill="none" stroke="#151518" stroke-width="2"/>
          </g>
          <ellipse cx="70" cy="96" rx="28" ry="22" fill="url(#${uid}-belly)"/>
          <ellipse cx="70" cy="92" rx="18" ry="10" fill="url(#${uid}-shine)" opacity="0.25"/>
          <g class="cuca-cadena">
            <path d="M54 78 Q70 86 86 78" fill="none" stroke="url(#${uid}-gold)" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="70" cy="84" r="5" fill="url(#${uid}-gold)" stroke="#5c4010" stroke-width="1"/>
            <circle cx="58" cy="80" r="3" fill="#d4a853"/>
            <circle cx="82" cy="80" r="3" fill="#d4a853"/>
          </g>
          <g class="maraca maraca--izq">
            <path d="M38 72 L14 32" stroke="#3d2314" stroke-width="6" stroke-linecap="round"/>
            <path d="M38 72 L14 32" stroke="#6b3f22" stroke-width="3.5" stroke-linecap="round"/>
            <ellipse cx="12" cy="26" rx="14" ry="17" fill="#0a0a0c"/>
            <ellipse cx="12" cy="24" rx="12" ry="15" fill="url(#${uid}-maraca)"/>
            <ellipse cx="8" cy="20" rx="4" ry="6" fill="#fff" opacity="0.45"/>
            <path d="M6 16 L18 30 M18 16 L6 30" stroke="#9a7209" stroke-width="2" stroke-linecap="round"/>
            <path d="M4 22 L20 22 M12 14 L12 32" stroke="#c41e3a" stroke-width="1.5" opacity="0.7"/>
            <circle cx="12" cy="24" r="11" fill="none" stroke="#5c4010" stroke-width="1"/>
          </g>
          <g class="maraca maraca--der">
            <path d="M102 72 L126 32" stroke="#3d2314" stroke-width="6" stroke-linecap="round"/>
            <path d="M102 72 L126 32" stroke="#6b3f22" stroke-width="3.5" stroke-linecap="round"/>
            <ellipse cx="128" cy="26" rx="14" ry="17" fill="#0a0a0c"/>
            <ellipse cx="128" cy="24" rx="12" ry="15" fill="url(#${uid}-maraca)"/>
            <ellipse cx="124" cy="20" rx="4" ry="6" fill="#fff" opacity="0.45"/>
            <path d="M122 16 L134 30 M134 16 L122 30" stroke="#9a7209" stroke-width="2" stroke-linecap="round"/>
            <path d="M120 22 L136 22 M128 14 L128 32" stroke="#1e7fc4" stroke-width="1.5" opacity="0.7"/>
            <circle cx="128" cy="24" r="11" fill="none" stroke="#5c4010" stroke-width="1"/>
          </g>
          <ellipse cx="70" cy="62" rx="16" ry="10" fill="#111"/>
          <g class="cucaracha-cabeza">
            <ellipse cx="70" cy="48" rx="32" ry="28" fill="#0a0a0c"/>
            <ellipse cx="70" cy="46" rx="29" ry="25" fill="url(#${uid}-shell)"/>
            <ellipse cx="58" cy="38" rx="10" ry="8" fill="url(#${uid}-shine)" opacity="0.4"/>
            <g class="cuca-antenas">
              <path d="M52 28 Q44 8 36 4" fill="none" stroke="#0a0a0c" stroke-width="4" stroke-linecap="round"/>
              <path d="M52 28 Q44 8 36 4" fill="none" stroke="#333" stroke-width="2"/>
              <circle cx="35" cy="4" r="5" fill="#0a0a0c"/>
              <circle cx="35" cy="4" r="3.5" fill="#c41e3a"/>
              <path d="M88 28 Q96 8 104 4" fill="none" stroke="#0a0a0c" stroke-width="4" stroke-linecap="round"/>
              <path d="M88 28 Q96 8 104 4" fill="none" stroke="#333" stroke-width="2"/>
              <circle cx="105" cy="4" r="5" fill="#0a0a0c"/>
              <circle cx="105" cy="4" r="3.5" fill="#d4a853"/>
            </g>
            <g class="cuca-ojos">
              ${
                starEyes
                  ? `
              <g class="ojo ojo--izq">
                <path d="M48 44 L58 52 L48 60 L52 52 Z" fill="#0a0a0c"/>
                <path d="M49 45 L57 52 L49 58 L53 52 Z" fill="#ffe566" stroke="#d4a853" stroke-width="1"/>
              </g>
              <g class="ojo ojo--der">
                <path d="M92 44 L82 52 L92 60 L88 52 Z" fill="#0a0a0c"/>
                <path d="M91 45 L83 52 L91 58 L87 52 Z" fill="#ffe566" stroke="#d4a853" stroke-width="1"/>
              </g>`
                  : `
              <g class="ojo ojo--izq">
                <ellipse cx="52" cy="50" rx="14" ry="16" fill="#0a0a0c"/>
                <ellipse cx="52" cy="49" rx="12" ry="14" fill="url(#${uid}-eye)"/>
                <ellipse cx="48" cy="44" rx="4" ry="5" fill="#fff" opacity="0.95"/>
                ${wink ? "" : '<circle cx="54" cy="52" r="3.5" fill="#111"/><circle cx="55" cy="51" r="1.2" fill="#fff"/>'}
                ${wink ? '<path d="M42 48 Q52 56 62 48" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>' : ""}
              </g>
              <g class="ojo ojo--der">
                <ellipse cx="88" cy="50" rx="14" ry="16" fill="#0a0a0c"/>
                <ellipse cx="88" cy="49" rx="12" ry="14" fill="url(#${uid}-eye)"/>
                <ellipse cx="84" cy="44" rx="4" ry="5" fill="#fff" opacity="0.95"/>
                <circle cx="90" cy="52" r="3.5" fill="#111"/>
                <circle cx="91" cy="51" r="1.2" fill="#fff"/>
              </g>`
              }
            </g>
            <ellipse cx="38" cy="56" rx="6" ry="3" fill="#ff4d6d" opacity="0.45"/>
            <ellipse cx="102" cy="56" rx="6" ry="3" fill="#ff4d6d" opacity="0.45"/>
            <g class="cuca-boca">
              <path d="M52 62 Q70 76 88 62" fill="#0a0a0c"/>
              <path d="M54 63 Q70 72 86 63" fill="#5c1018"/>
              <path d="M56 64 Q70 70 84 64" fill="#c41e3a"/>
              ${tongue ? '<ellipse cx="70" cy="70" rx="6" ry="5" fill="#ff6b8a"/>' : ""}
              <path d="M58 64 L62 68 M78 64 L74 68" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
            </g>
          </g>
          <g class="cuca-sombrero">
            <ellipse cx="70" cy="22" rx="46" ry="9" fill="#0a0a0c"/>
            <ellipse cx="70" cy="20" rx="44" ry="8" fill="url(#${uid}-hat)"/>
            <path d="M38 20 Q70 -2 102 20 Z" fill="#0a0a0c"/>
            <path d="M40 19 Q70 2 100 19 Z" fill="url(#${uid}-hat)"/>
            <ellipse cx="70" cy="19" rx="22" ry="9" fill="#9f1239"/>
            <rect x="42" y="16" width="56" height="6" rx="2" fill="url(#${uid}-gold)"/>
            <path d="M46 17 H94" stroke="#fff" stroke-width="0.8" opacity="0.4"/>
            <circle cx="52" cy="19" r="2" fill="#5c4010"/>
            <circle cx="70" cy="19" r="2.5" fill="#f5e6a8"/>
            <circle cx="88" cy="19" r="2" fill="#5c4010"/>
          </g>
          <g class="cuca-brazos" stroke-linecap="round">
            <path d="M38 78 Q28 68 32 58" fill="none" stroke="#0a0a0c" stroke-width="5"/>
            <path d="M38 78 Q28 68 32 58" fill="none" stroke="url(#${uid}-shell)" stroke-width="3"/>
            <circle cx="32" cy="56" r="6" fill="#111"/>
            <circle cx="32" cy="56" r="4" fill="#2a2a30"/>
            <path d="M102 78 Q112 68 108 58" fill="none" stroke="#0a0a0c" stroke-width="5"/>
            <path d="M102 78 Q112 68 108 58" fill="none" stroke="url(#${uid}-shell)" stroke-width="3"/>
            <circle cx="108" cy="56" r="6" fill="#111"/>
            <circle cx="108" cy="56" r="4" fill="#2a2a30"/>
          </g>
        </g>
      </svg>
    `;
  }

  function renderCucarachas() {
    if (!stage) return;
    const bailarines = [
      { cls: "cucaracha-dancer--1", delay: "0s" },
      { cls: "cucaracha-dancer--2", delay: "-0.4s" },
      { cls: "cucaracha-dancer--3", delay: "-0.9s" },
      { cls: "cucaracha-dancer--4", delay: "-1.2s" },
      { cls: "cucaracha-dancer--5", delay: "-0.6s" },
      { cls: "cucaracha-dancer--6", delay: "-1.5s" },
    ];
    stage.innerHTML = bailarines
      .map(
        (b, i) => `
      <div class="cucaracha-dancer ${b.cls}" style="animation-delay: ${b.delay}">
        ${svgCucaracha(i)}
      </div>
    `
      )
      .join("");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFiestaUI);
  } else {
    initFiestaUI();
  }
})();
