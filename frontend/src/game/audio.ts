export type EfectoSonido =
  | 'salto'
  | 'dobleSalto'
  | 'aterrizar'
  | 'moneda'
  | 'puerta'
  | 'acierto'
  | 'fallo'
  | 'nivel'
  | 'victoria';

export type PistaMusica = 'inicio' | 'nivel';

export interface PreferenciasAudio {
  musicaActiva: boolean;
  efectosActivos: boolean;
}

const CLAVE_PREFERENCIAS_AUDIO = 'cody-cloud-jump-audio-v1';
const VOLUMEN_MUSICA_ACTIVA = 0.14;
const VOLUMEN_MUSICA_INICIO = 0.11;
const VOLUMEN_MUSICA_ATENUADA = 0.06;
const VOLUMEN_EFECTOS = 0.24;
const INTERVALO_PASO_NIVEL_MS = 165;
const INTERVALO_PASO_INICIO_MS = 210;
const NOTA_SILENCIO = 0;

// Tema cálido y relajado para la pantalla principal.
const MELODIA_INICIO: readonly number[] = [
  523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0,
  440.0, 0, 523.25, 659.25, 0, 587.33, 523.25, 0,
];
const BAJO_INICIO: readonly number[] = [
  130.81, 0, 196.0, 0, 174.61, 0, 196.0, 0,
  110.0, 0, 164.81, 0, 146.83, 0, 196.0, 0,
];

// Melodías alegres de 16 pasos (frecuencias en Hz; 0 = silencio) para cada nivel.
const MELODIAS_NIVEL: readonly (readonly number[])[] = [
  [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25, 523.25, 0, 783.99, 880, 783.99, 659.25, 587.33, 0],
  [587.33, 659.25, 783.99, 0, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 0, 783.99, 659.25, 587.33, 0],
  [659.25, 0, 783.99, 987.77, 880, 783.99, 659.25, 783.99, 880, 0, 987.77, 1046.5, 987.77, 880, 783.99, 0],
];

const BAJOS_NIVEL: readonly (readonly number[])[] = [
  [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 130.81, 0, 174.61, 0, 196.0, 0, 146.83, 0],
  [146.83, 0, 220.0, 0, 164.81, 0, 220.0, 0, 130.81, 0, 196.0, 0, 174.61, 0, 146.83, 0],
  [164.81, 0, 246.94, 0, 196.0, 0, 246.94, 0, 174.61, 0, 261.63, 0, 196.0, 0, 164.81, 0],
];

function cargarPreferencias(): PreferenciasAudio {
  try {
    const guardado = window.localStorage.getItem(CLAVE_PREFERENCIAS_AUDIO);
    if (!guardado) return { musicaActiva: true, efectosActivos: true };
    const parsed = JSON.parse(guardado) as Partial<PreferenciasAudio>;
    return {
      musicaActiva: parsed.musicaActiva !== false,
      efectosActivos: parsed.efectosActivos !== false,
    };
  } catch (error) {
    console.warn('No se pudieron leer las preferencias de audio:', error);
    return { musicaActiva: true, efectosActivos: true };
  }
}

function guardarPreferencias(preferencias: PreferenciasAudio): void {
  try {
    window.localStorage.setItem(CLAVE_PREFERENCIAS_AUDIO, JSON.stringify(preferencias));
  } catch (error) {
    console.warn('No se pudieron guardar las preferencias de audio:', error);
  }
}

/** Sintetizador 16-bit basado en Web Audio API para música de fondo y efectos de sonido. */
export class AudioJuego {
  private contexto: AudioContext | null = null;
  private gananciaMusica: GainNode | null = null;
  private gananciaEfectos: GainNode | null = null;
  private temporizadorMusica: number | null = null;
  private pasoMusica = 0;
  private pistaActual: PistaMusica = 'inicio';
  private nivelActual = 0;
  private musicaEnReproduccion = false;
  private atenuada = false;
  private preferencias: PreferenciasAudio;

  constructor() {
    this.preferencias = cargarPreferencias();
  }

  obtenerPreferencias(): PreferenciasAudio {
    return { ...this.preferencias };
  }

  private asegurarContexto(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.contexto) {
      const ConstructorAudio = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!ConstructorAudio) return null;
      this.contexto = new ConstructorAudio();
      this.gananciaMusica = this.contexto.createGain();
      this.gananciaEfectos = this.contexto.createGain();
      this.gananciaMusica.connect(this.contexto.destination);
      this.gananciaEfectos.connect(this.contexto.destination);
      this.aplicarVolumenes();
    }
    return this.contexto;
  }

  private aplicarVolumenes(): void {
    if (!this.contexto || !this.gananciaMusica || !this.gananciaEfectos) return;
    const ahora = this.contexto.currentTime;
    const volumenMusica = !this.preferencias.musicaActiva
      ? 0
      : this.atenuada
        ? VOLUMEN_MUSICA_ATENUADA
        : this.pistaActual === 'inicio'
          ? VOLUMEN_MUSICA_INICIO
          : VOLUMEN_MUSICA_ACTIVA;
    const volumenEfectos = this.preferencias.efectosActivos ? VOLUMEN_EFECTOS : 0;
    this.gananciaMusica.gain.setTargetAtTime(volumenMusica, ahora, 0.03);
    this.gananciaEfectos.gain.setTargetAtTime(volumenEfectos, ahora, 0.01);
  }

  /** Desbloquea el AudioContext tras la primera interacción del usuario. */
  desbloquear(): void {
    const ctx = this.asegurarContexto();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch((error: unknown) => {
        console.warn('No se pudo reanudar el contexto de audio:', error);
      });
    }
    if (this.musicaEnReproduccion && this.preferencias.musicaActiva) this.arrancarSecuenciador();
  }

  alternarMusica(): PreferenciasAudio {
    this.desbloquear();
    this.preferencias = { ...this.preferencias, musicaActiva: !this.preferencias.musicaActiva };
    guardarPreferencias(this.preferencias);
    this.aplicarVolumenes();
    if (this.preferencias.musicaActiva && this.musicaEnReproduccion && this.temporizadorMusica === null) {
      this.arrancarSecuenciador();
    } else if (!this.preferencias.musicaActiva) {
      this.detenerSecuenciador();
    }
    return this.obtenerPreferencias();
  }

  alternarEfectos(): PreferenciasAudio {
    this.desbloquear();
    this.preferencias = { ...this.preferencias, efectosActivos: !this.preferencias.efectosActivos };
    guardarPreferencias(this.preferencias);
    this.aplicarVolumenes();
    if (this.preferencias.efectosActivos) {
      this.reproducirEfecto('moneda', 1);
    }
    return this.obtenerPreferencias();
  }

  sincronizarMusica(activaEnEscena: boolean, pista: PistaMusica, nivelIndex: number, atenuada: boolean): void {
    const cambioPista = this.pistaActual !== pista;
    this.pistaActual = pista;
    this.nivelActual = Math.max(0, Math.min(nivelIndex, MELODIAS_NIVEL.length - 1));
    this.atenuada = atenuada;
    this.musicaEnReproduccion = activaEnEscena;
    this.aplicarVolumenes();
    if (cambioPista) {
      this.pasoMusica = 0;
      this.detenerSecuenciador();
    }
    if (this.contexto && activaEnEscena && this.preferencias.musicaActiva) {
      this.arrancarSecuenciador();
    } else {
      this.detenerSecuenciador();
    }
  }

  private arrancarSecuenciador(): void {
    if (this.temporizadorMusica !== null) return;
    const intervalo = this.pistaActual === 'inicio' ? INTERVALO_PASO_INICIO_MS : INTERVALO_PASO_NIVEL_MS;
    this.temporizadorMusica = window.setInterval(() => {
      this.tocarPasoMusica();
    }, intervalo);
  }

  private detenerSecuenciador(): void {
    if (this.temporizadorMusica !== null) {
      window.clearInterval(this.temporizadorMusica);
      this.temporizadorMusica = null;
    }
  }

  private tocarPasoMusica(): void {
    if (!this.preferencias.musicaActiva || !this.musicaEnReproduccion) return;
    const ctx = this.contexto;
    if (!ctx || ctx.state !== 'running' || !this.gananciaMusica) return;

    const melodia = this.pistaActual === 'inicio' ? MELODIA_INICIO : MELODIAS_NIVEL[this.nivelActual];
    const bajo = this.pistaActual === 'inicio' ? BAJO_INICIO : BAJOS_NIVEL[this.nivelActual];
    const idx = this.pasoMusica % melodia.length;
    this.pasoMusica++;

    const notaMelodia = melodia[idx];
    const notaBajo = bajo[idx];
    const inicio = ctx.currentTime + 0.01;

    if (notaMelodia > NOTA_SILENCIO) {
      this.programarTono(ctx, this.gananciaMusica, notaMelodia, notaMelodia, inicio, 0.13, 'triangle', 0.45);
    }
    if (notaBajo > NOTA_SILENCIO) {
      this.programarTono(ctx, this.gananciaMusica, notaBajo, notaBajo, inicio, 0.14, 'sine', 0.55);
    }
  }

  private programarTono(
    ctx: AudioContext,
    destino: GainNode,
    frecuenciaInicial: number,
    frecuenciaFinal: number,
    inicio: number,
    duracion: number,
    tipo: OscillatorType,
    amplitud: number,
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuenciaInicial, inicio);
    if (frecuenciaFinal !== frecuenciaInicial) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, frecuenciaFinal), inicio + duracion);
    }
    env.gain.setValueAtTime(0.0001, inicio);
    env.gain.linearRampToValueAtTime(amplitud, inicio + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
    osc.connect(env);
    env.connect(destino);
    osc.start(inicio);
    osc.stop(inicio + duracion + 0.02);
  }

  /** Reproduce un efecto de sonido retro si los efectos están habilitados. */
  reproducirEfecto(efecto: EfectoSonido, racha = 1): void {
    if (!this.preferencias.efectosActivos) return;
    const ctx = this.asegurarContexto();
    if (!ctx || !this.gananciaEfectos) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const t = ctx.currentTime;
    const bus = this.gananciaEfectos;

    switch (efecto) {
      case 'salto':
        this.programarTono(ctx, bus, 250, 540, t, 0.13, 'square', 0.35);
        break;
      case 'dobleSalto':
        this.programarTono(ctx, bus, 390, 790, t, 0.15, 'triangle', 0.55);
        break;
      case 'aterrizar':
        this.programarTono(ctx, bus, 145, 72, t, 0.06, 'sine', 0.32);
        break;
      case 'moneda': {
        const factor = 1 + Math.min(racha - 1, 3) * 0.06;
        this.programarTono(ctx, bus, 987.77 * factor, 987.77 * factor, t, 0.07, 'square', 0.28);
        this.programarTono(ctx, bus, 1318.51 * factor, 1318.51 * factor, t + 0.065, 0.14, 'square', 0.32);
        break;
      }
      case 'puerta':
        this.programarTono(ctx, bus, 523.25, 523.25, t, 0.08, 'triangle', 0.45);
        this.programarTono(ctx, bus, 659.25, 659.25, t + 0.07, 0.08, 'triangle', 0.45);
        this.programarTono(ctx, bus, 783.99, 783.99, t + 0.14, 0.14, 'triangle', 0.5);
        break;
      case 'acierto':
        [523.25, 659.25, 783.99, 1046.5].forEach((nota, i) => {
          this.programarTono(ctx, bus, nota, nota, t + i * 0.07, 0.14, 'triangle', 0.52);
        });
        break;
      case 'fallo':
        this.programarTono(ctx, bus, 330, 240, t, 0.12, 'sawtooth', 0.25);
        this.programarTono(ctx, bus, 220, 145, t + 0.11, 0.18, 'sawtooth', 0.28);
        break;
      case 'nivel':
        [392.0, 493.88, 587.33, 783.99].forEach((nota, i) => {
          this.programarTono(ctx, bus, nota, nota, t + i * 0.085, 0.17, 'triangle', 0.55);
        });
        break;
      case 'victoria':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((nota, i) => {
          this.programarTono(ctx, bus, nota, nota, t + i * 0.095, i === 5 ? 0.3 : 0.14, 'triangle', 0.58);
        });
        break;
    }
  }

  destruir(): void {
    this.detenerSecuenciador();
    if (this.contexto) {
      void this.contexto.close().catch(() => undefined);
      this.contexto = null;
    }
  }
}
