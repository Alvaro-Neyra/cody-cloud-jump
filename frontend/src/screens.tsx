import { ArrowRight, ChevronRight, Cloud, Gamepad2, Layers3, Music, Play, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import type { PreferenciasAudio } from './game/audio';
import HeroScene from './game/HeroScene';
import cody from './assets/cody-idle.png';

interface PropsControlesAudio {
  audio: PreferenciasAudio;
  alternarMusica: () => void;
  alternarEfectos: () => void;
  compacto?: boolean;
}

export function ControlesAudio({ audio, alternarMusica, alternarEfectos, compacto = false }: PropsControlesAudio) {
  return <div className={`audio-controls ${compacto ? 'compact' : ''}`} role="group" aria-label="Controles de audio">
    <button
      type="button"
      className={`button audio-button ${audio.musicaActiva ? 'active' : 'muted'}`}
      aria-pressed={audio.musicaActiva}
      aria-label={audio.musicaActiva ? 'Desactivar música de fondo' : 'Activar música de fondo'}
      title={audio.musicaActiva ? 'Música: Activada' : 'Música: Desactivada'}
      onClick={alternarMusica}
    >
      <Music size={16} />
      {!compacto && <span>Música</span>}
    </button>
    <button
      type="button"
      className={`button audio-button ${audio.efectosActivos ? 'active' : 'muted'}`}
      aria-pressed={audio.efectosActivos}
      aria-label={audio.efectosActivos ? 'Desactivar efectos de sonido' : 'Activar efectos de sonido'}
      title={audio.efectosActivos ? 'Efectos: Activados' : 'Efectos: Desactivados'}
      onClick={alternarEfectos}
    >
      {audio.efectosActivos ? <Volume2 size={16} /> : <VolumeX size={16} />}
      {!compacto && <span>Efectos</span>}
    </button>
  </div>;
}

export function HomeScreen({
  start,
  openRanking,
  audio,
  alternarMusica,
  alternarEfectos,
  alTocarCody,
}: {
  start: () => void;
  openRanking: () => void;
  audio: PreferenciasAudio;
  alternarMusica: () => void;
  alternarEfectos: () => void;
  alTocarCody: () => void;
}) {
  return <main className="home-screen">
    <header className="home-header home-shell">
      <div className="home-brand"><span className="brand-icon"><Cloud size={21} strokeWidth={2.5} /></span> CODY CLOUD JUMP</div>
      <div className="home-actions">
        <ControlesAudio audio={audio} alternarMusica={alternarMusica} alternarEfectos={alternarEfectos} />
        <button className="button ranking-button" type="button" onClick={openRanking}><Trophy size={17} /> Ranking</button>
      </div>
    </header>

    <section className="home-shell home-hero" aria-labelledby="game-title">
      <div className="home-intro">
        <p className="home-label">PLATAFORMAS 2D <span aria-hidden="true">✦</span> TRIVIA AWS</p>
        <h1 id="game-title"><span>CODY</span><span>CLOUD</span><span>JUMP<span className="title-dot">.</span></span></h1>
        <p className="home-description">Salta entre islas flotantes y responde preguntas de AWS para abrir el camino de Cody.</p>
        <button type="button" className="button home-start" onClick={start}><Play size={18} fill="currentColor" /> Jugar ahora <ArrowRight size={22} /></button>
      </div>
      <figure className="hero-picture">
        <HeroScene alTocarCody={alTocarCody} />
      </figure>
    </section>

    <section className="home-guide home-shell" aria-label="Cómo jugar">
      <article><span className="guide-icon periwinkle"><Gamepad2 size={23} /></span><div><h2>Controles</h2><p className="guide-keys"><kbd>A</kbd><kbd>D</kbd> o <kbd>←</kbd><kbd>→</kbd> · <kbd>Espacio</kbd> salta</p><p className="guide-touch">Usa los botones táctiles durante la partida.</p></div></article>
      <article><span className="guide-icon honey"><Zap size={23} /></span><div><h2>Preguntas AWS</h2><p>15 segundos para abrir cada puente.</p></div></article>
      <article><span className="guide-icon mint"><Layers3 size={23} /></span><div><h2>Tres niveles</h2><p>De Cómputo a Redes e IA.</p></div></article>
    </section>

    <footer className="home-shell home-footer">AWS Hackathon <span aria-hidden="true">✦</span> Código Facilito</footer>
  </main>;
}

export function LoadingScreen({ label, error, retry, back }: { label: string; error?: string; retry?: () => void; back?: () => void }) {
  return <main className="loading-screen" aria-busy={!error}>
    <section className="loading-content" aria-labelledby="loading-title">
      <div className="loading-art"><img src={cody} width="103" height="96" alt="Cody amigable en pixel art" /><span aria-hidden="true" /></div>
      <h1 id="loading-title">{error ? 'La carga se interrumpió' : 'Cargando…'}</h1>
      {error ? <>
        <p role="alert">{error}</p>
        <div className="actions"><button className="button secondary" type="button" onClick={back}>Volver al inicio</button><button className="button primary" type="button" onClick={retry}>Reintentar <ChevronRight size={18} /></button></div>
      </> : <>
        <div className="loading-track" role="progressbar" aria-label={'Cargando ' + label}><span /></div>
        <p role="status">{label}</p>
      </>}
    </section>
  </main>;
}
