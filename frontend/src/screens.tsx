import { ArrowRight, ChevronRight, Cloud, Gamepad2, Layers3, Play, Trophy, Zap } from 'lucide-react';
import cody from './assets/cody-pixel.png';
import sky from './assets/sky-illustration.png';

export function HomeScreen({ start, openRanking }: { start: () => void; openRanking: () => void }) {
  return <main className="home-screen">
    <header className="home-header home-shell">
      <div className="home-brand"><span className="brand-icon"><Cloud size={21} strokeWidth={2.5} /></span> CODY CLOUD JUMP</div>
      <button className="button ranking-button" type="button" onClick={openRanking}><Trophy size={17} /> Ranking</button>
    </header>

    <section className="home-shell home-hero" aria-labelledby="game-title">
      <div className="home-intro">
        <p className="home-label">PLATAFORMAS 2D <span aria-hidden="true">✦</span> TRIVIA AWS</p>
        <h1 id="game-title"><span>CODY</span><span>CLOUD</span><span>JUMP<span className="title-dot">.</span></span></h1>
        <p className="home-description">Salta entre islas flotantes y responde preguntas de AWS para abrir el camino de Cody.</p>
        <button type="button" className="button home-start" onClick={start}><Play size={18} fill="currentColor" /> Jugar ahora <ArrowRight size={22} /></button>
      </div>
      <figure className="hero-picture">
        <img src={sky} alt="Cody en pixel art sobre una isla flotante, rodeado de nubes y monedas" width="242" height="180" />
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
      <div className="loading-art"><img src={cody} width="56" height="48" alt="Cody en pixel art" /><span aria-hidden="true" /></div>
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
