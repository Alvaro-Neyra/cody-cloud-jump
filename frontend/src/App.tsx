import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronRight, Cloud, Clock3, Gamepad2, Heart, Layers3, Play, RotateCcw, Trophy, X, Zap } from 'lucide-react';
import { Component, useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, PointerEvent, ReactNode } from 'react';
import type { RankingEntry } from '../../shared/ranking';
import { compareEntries, RANKING } from '../../shared/ranking';
import { GAME, LEVELS } from './game/config';
import { Run } from './game/run';
import type { Input } from './game/run';
import World from './game/World';
import { getRanking, rankingIsGlobal, submitScore } from './ranking';

const number = new Intl.NumberFormat('es-CO');
const KEY_LEFT = ['KeyA', 'ArrowLeft'];
const KEY_RIGHT = ['KeyD', 'ArrowRight'];
const KEY_JUMP = ['Space', 'KeyW', 'ArrowUp'];
const options = ['A', 'B', 'C', 'D'];

function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className="scene-error" role="alert">No se pudo iniciar la escena 3D. Activa WebGL y vuelve a cargar la página.</div> : this.props.children;
  }
}

function Dialog({ title, children, close }: { title: string; children: ReactNode; close?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className="dialog" aria-label={title} onCancel={(event) => { event.preventDefault(); close?.(); }}>
    {close && <button className="close" type="button" aria-label="Cerrar" onClick={close}><X size={22} /></button>}
    {children}
  </dialog>;
}

function RankingDialog({ close, latest }: { close: () => void; latest: RankingEntry | null }) {
  const [rows, setRows] = useState<RankingEntry[]>([]);
  const [status, setStatus] = useState('Cargando partidas…');
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus('Cargando partidas…');
    setFailed(false);
    void getRanking().then((entries) => {
      if (!active) return;
      const withLatest = latest && !entries.some(({ id }) => id === latest.id) ? [...entries, latest] : entries;
      setRows(withLatest.sort(compareEntries).slice(0, RANKING.size));
      setStatus(withLatest.length ? '' : 'Todavía no hay partidas registradas.');
    }).catch((error: unknown) => {
      if (!active) return;
      setRows([]);
      setFailed(true);
      setStatus(error instanceof Error ? error.message : 'No se pudo cargar el ranking.');
    });
    return () => { active = false; };
  }, [latest, query]);
  return <Dialog title="Ranking" close={close}>
    <div className="dialog-icon"><Trophy size={23} /></div>
    <p className="eyebrow">{rankingIsGlobal ? 'CLASIFICACIÓN GLOBAL' : 'ESTE DISPOSITIVO'}</p>
    <h2>Mejores partidas</h2>
    {status && <p role={failed ? 'alert' : 'status'}>{status}</p>}
    {failed && <button type="button" className="button secondary" onClick={() => setQuery(query + 1)}>Reintentar</button>}
    {!!rows.length && <div className="table-wrap"><table>
      <thead><tr><th>#</th><th>Jugador</th><th>Puntos</th><th>Tiempo</th><th>Nivel</th></tr></thead>
      <tbody>{rows.map((row, i) => <tr key={row.id} className={latest?.id === row.id ? 'highlight' : undefined}>
        <td>{i + 1}</td><td>{row.nombreJugador}</td><td>{number.format(row.puntaje)}</td><td>{clock(row.tiempoSegundos)}</td><td>{row.nivelAlcanzado}</td>
      </tr>)}</tbody>
    </table></div>}
  </Dialog>;
}

function TouchControls({ input }: { input: Input }) {
  const capture = (event: PointerEvent<HTMLButtonElement>) => event.currentTarget.setPointerCapture(event.pointerId);
  const move = (key: 'left' | 'right', value: boolean, event: PointerEvent<HTMLButtonElement>) => {
    if (value) capture(event);
    input[key] = value;
  };
  return <div className="touch-controls" aria-label="Controles táctiles">
    <div className="touch-move">
      <button type="button" aria-label="Mover a la izquierda" onPointerDown={(e) => move('left', true, e)} onLostPointerCapture={(e) => move('left', false, e)}><ArrowLeft /></button>
      <button type="button" aria-label="Mover a la derecha" onPointerDown={(e) => move('right', true, e)} onLostPointerCapture={(e) => move('right', false, e)}><ArrowRight /></button>
    </div>
    <button type="button" aria-label="Saltar" onPointerDown={(e) => { capture(e); input.jump = true; }} onClick={(e) => { if (e.detail === 0) input.jump = true; }}><ArrowUp /></button>
  </div>;
}

export default function App() {
  const [run] = useState(() => new Run());
  const [input] = useState<Input>({ left: false, right: false, jump: false });
  const [, render] = useState(0);
  const [ranking, showRanking] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);
  const [player, setPlayer] = useState('');
  const [saveId, setSaveId] = useState('');
  const [saved, setSaved] = useState<RankingEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const now = performance.now();
  const home = run.phase === 'home';
  const completed = run.phase === 'won' || run.phase === 'lost';
  const elapsed = run.elapsed(now);
  const refresh = useCallback(() => render((count) => count + 1), []);
  const resetInput = useCallback(() => { input.left = false; input.right = false; input.jump = false; }, [input]);

  const answer = useCallback((index: number) => {
    run.answer(index, performance.now());
    resetInput();
    refresh();
  }, [refresh, resetInput, run]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (run.phase !== 'home' && run.phase !== 'won' && run.phase !== 'lost') {
        run.tickClock(performance.now());
        refresh();
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [refresh, run]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (run.phase === 'quiz' && !event.repeat && /^[1-4]$/.test(event.key)) { answer(Number(event.key) - 1); return; }
      if (run.phase !== 'playing' || ranking || confirmHome || event.altKey || event.ctrlKey || event.metaKey) return;
      if (![...KEY_LEFT, ...KEY_RIGHT, ...KEY_JUMP].includes(event.code)) return;
      if (event.target instanceof HTMLElement && event.target.closest('button, input, a')) return;
      event.preventDefault();
      if (KEY_LEFT.includes(event.code)) input.left = true;
      if (KEY_RIGHT.includes(event.code)) input.right = true;
      if (!event.repeat && KEY_JUMP.includes(event.code)) input.jump = true;
    };
    const up = (event: KeyboardEvent) => {
      if (KEY_LEFT.includes(event.code)) input.left = false;
      if (KEY_RIGHT.includes(event.code)) input.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', resetInput);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', resetInput);
    };
  }, [answer, confirmHome, input, ranking, resetInput, run]);

  function start() {
    resetInput();
    run.start(performance.now());
    setSaveId(crypto.randomUUID());
    setSaved(null);
    setError('');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    refresh();
  }

  function goHome() {
    resetInput();
    run.phase = 'home';
    setConfirmHome(false);
    refresh();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || saved) return;
    setSaving(true);
    setError('');
    try {
      const record = await submitScore({ nombreJugador: player, puntaje: run.score, tiempoSegundos: elapsed, nivelAlcanzado: run.levelIndex + 1 }, saveId);
      setSaved(record);
      showRanking(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo guardar la partida.'); }
    finally { setSaving(false); }
  }

  return <div className="app">
    <header className="topbar">
      <div className="shell bar-content">
        <button className="brand" type="button" onClick={() => { if (home || completed) goHome(); else { resetInput(); setConfirmHome(true); } }} aria-label="Cody Cloud Jump, inicio">
          <span className="brand-icon"><Cloud size={23} strokeWidth={2.4} /></span><span>CODY<span className="brand-alt"> / </span>CLOUD JUMP</span>
        </button>
        {(home || completed) && <button className="button nav-ranking" type="button" onClick={() => showRanking(true)}><Trophy size={17} /> Ranking</button>}
        {!home && !completed && <button className="button nav-ranking" type="button" onClick={() => { resetInput(); setConfirmHome(true); }}><ArrowLeft size={17} /> Inicio</button>}
      </div>
    </header>

    <main className="shell main-content">
      <section className={`stage ${home ? 'stage-home' : 'stage-game'}`} aria-label="Cody Cloud Jump">
        <div className="viewport"><SceneBoundary><World run={run} input={input} home={home} paused={confirmHome} update={refresh} /></SceneBoundary></div>
        {home ? <div className="hero">
          <div className="hero-content">
            <div className="hero-tag"><span /> AVENTURA 3D · TRIVIA AWS</div>
            <h1>CODY<br /><span>CLOUD JUMP<span className="punctuation">.</span></span></h1>
            <p>Salta entre islas flotantes, activa puentes con tus conocimientos de AWS y lleva a Cody hasta la cima.</p>
            <button type="button" className="button primary" onClick={start}><Play size={19} fill="currentColor" /> Jugar ahora <ChevronRight size={19} className="button-end" /></button>
          </div>
          <a className="hero-guide" href="#controls"><ArrowDown size={15} /> Cómo jugar</a>
        </div> : <>
          <div className="hud">
            <div className="hud-level"><span>NIVEL {run.levelIndex + 1} / {LEVELS.length}</span><strong>{run.level.name}</strong></div>
            <div className="hud-data">
              <div className="hearts" aria-label={`${run.lives} vidas`} title={`${run.lives} vidas`}>{Array.from({ length: GAME.lives }, (_, i) => <Heart key={i} size={20} fill={i < run.lives ? 'currentColor' : 'none'} />)}</div>
              <div className="hud-stat" aria-label="Puntaje"><Zap size={16} /><strong>{number.format(run.score)}</strong></div>
              <div className="hud-stat" aria-label="Racha"><span>×{run.multiplier}</span></div>
              <div className="hud-stat" aria-label="Tiempo"><Clock3 size={16} /><strong>{clock(elapsed)}</strong></div>
            </div>
          </div>
          <div className="route-progress"><div style={{ width: `${Math.max(0, Math.min(run.x / run.level.exit * 100, 100))}%` }} /></div>
          {run.power && <div className="power"><Zap size={16} /> {run.power} <strong>{Math.ceil(run.powerUntil - run.levelTime)} s</strong></div>}
          {run.phase === 'playing' && <TouchControls input={input} />}
        </>}
      </section>

      <section className="guide" id="controls" aria-label="Cómo jugar">
        <article><span className="guide-icon purple"><Gamepad2 size={22} /></span><div><h2>Controles</h2><div className="key-row"><kbd>A</kbd><kbd>D</kbd> o <kbd>←</kbd><kbd>→</kbd> · <kbd>Espacio</kbd> salta</div></div></article>
        <article><span className="guide-icon amber"><Zap size={22} /></span><div><h2>Preguntas AWS</h2><p>15 segundos para activar cada puente</p></div></article>
        <article><span className="guide-icon green"><Layers3 size={22} /></span><div><h2>Tres niveles</h2><p>De Cómputo a Redes e IA</p></div></article>
      </section>
      <footer className="footer"><span>Cody Cloud Jump</span><span>AWS Hackathon <span aria-hidden="true">·</span> Código Facilito</span></footer>
    </main>

    {confirmHome && <Dialog title="Volver al inicio" close={() => setConfirmHome(false)}>
      <h2>¿Volver al inicio?</h2><p>Se cerrará la partida actual.</p>
      <div className="actions"><button type="button" className="button secondary" onClick={() => setConfirmHome(false)}>Seguir jugando</button><button type="button" className="button primary" onClick={goHome}>Volver al inicio</button></div>
    </Dialog>}
    {run.phase === 'quiz' && run.question && <Dialog title="Preguntas AWS">
      <div className="quiz-top"><div className="dialog-icon"><Zap size={23} /></div><div className={`timer ${run.quizRemaining(now) <= 5 ? 'urgent' : ''}`}><Clock3 size={17} /> {run.quizRemaining(now)} s</div></div>
      <p className="eyebrow">PUERTA AWS {run.nextGate + 1} DE {run.level.gates.length}</p>
      <h2>{run.question.text}</h2>
      <div className="answers">{run.question.answers.map((option, i) => <button type="button" key={option} onClick={() => answer(i)}><span>{options[i]}</span>{option}<ChevronRight size={17} /></button>)}</div>
    </Dialog>}
    {run.phase === 'feedback' && run.feedback && <Dialog title="Resultado de la pregunta">
      <div className={`dialog-icon ${run.feedback.correct ? 'success' : 'failure'}`}>{run.feedback.correct ? <Check size={24} /> : <Heart size={24} />}</div>
      <h2>{run.feedback.correct ? '¡Puente activado!' : run.feedback.timedOut ? 'Se acabó el tiempo' : 'Perdiste una vida'}</h2>
      <p>{run.feedback.explanation}</p>
      {run.feedback.correct && <p className="inline-power"><Zap size={17} /> {run.power}</p>}
      <button type="button" className="button primary" onClick={() => { resetInput(); run.continueQuiz(performance.now()); refresh(); }}>{run.feedback.correct ? 'Continuar' : run.lives ? 'Volver a intentar' : 'Ver resultado'} <ArrowRight size={17} /></button>
    </Dialog>}
    {run.phase === 'between' && <Dialog title="Nivel superado">
      <div className="dialog-icon success"><Check size={24} /></div><p className="eyebrow">NIVEL {run.levelIndex + 1} COMPLETADO</p>
      <h2>{run.level.name}</h2><p>Siguiente nivel · {LEVELS[run.levelIndex + 1].name}</p>
      <button type="button" className="button primary" onClick={() => { resetInput(); run.nextLevel(); refresh(); }}>Siguiente nivel <ArrowRight size={17} /></button>
    </Dialog>}
    {completed && !ranking && <Dialog title={run.phase === 'won' ? 'Victoria' : 'Fin de la partida'} close={goHome}>
      <div className={`dialog-icon ${run.phase === 'won' ? 'success' : 'failure'}`}>{run.phase === 'won' ? <Trophy size={24} /> : <Heart size={24} />}</div>
      <h2>{run.phase === 'won' ? '¡Llegaste a la cima!' : 'Fin de la partida'}</h2>
      <div className="result-stats"><span><strong>{number.format(run.score)}</strong> puntos</span><span><strong>{clock(elapsed)}</strong> tiempo</span><span><strong>{run.levelIndex + 1} / {LEVELS.length}</strong> nivel</span></div>
      {!saved && <form className="score-form" onSubmit={save}>
        <label htmlFor="player">Tu nombre en el ranking</label>
        <input id="player" value={player} onChange={(event) => setPlayer(event.currentTarget.value)} maxLength={RANKING.maxName} required autoComplete="nickname" placeholder="Nombre de jugador" />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={saving} className="button primary"><Trophy size={17} /> {saving ? 'Guardando…' : 'Guardar puntaje'}</button>
      </form>}
      <div className="actions"><button type="button" className="button secondary" onClick={start}><RotateCcw size={17} /> Jugar otra vez</button>{saved && <button type="button" className="button primary" onClick={() => showRanking(true)}><Trophy size={17} /> Ver ranking</button>}</div>
    </Dialog>}
    {ranking && <RankingDialog close={() => showRanking(false)} latest={saved} />}
  </div>;
}
