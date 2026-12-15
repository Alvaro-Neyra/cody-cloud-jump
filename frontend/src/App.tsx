import { ArrowLeft, ArrowRight, ArrowUp, Check, ChevronRight, Clock3, Heart, RotateCcw, Trophy, X, Zap } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, PointerEvent, ReactNode } from 'react';
import type { RankingEntry } from '../../shared/ranking';
import { compareEntries, RANKING } from '../../shared/ranking';
import { GAME, LEVELS } from './game/config';
import { AudioJuego } from './game/audio';
import type { PreferenciasAudio } from './game/audio';
import type { CodySprites } from './game/PixelWorld';
import { Run } from './game/run';
import type { Input } from './game/run';
import { CODY_SPRITE_URLS, loadCodySprites } from './game/sprites';
import { getRanking, rankingIsGlobal, submitScore } from './ranking';
import { ControlesAudio, HomeScreen, LoadingScreen } from './screens';

const number = new Intl.NumberFormat('es-CO');
const KEY_LEFT = ['KeyA', 'ArrowLeft'];
const KEY_RIGHT = ['KeyD', 'ArrowRight'];
const KEY_JUMP = ['Space', 'KeyW', 'ArrowUp'];
const options = ['A', 'B', 'C', 'D'];
const MIN_LOAD_MS = 730;
const loadWorld = () => import('./game/PixelWorld');
const PixelWorld = lazy(loadWorld);

function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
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
  const [audio] = useState(() => new AudioJuego());
  const [prefsAudio, setPrefsAudio] = useState<PreferenciasAudio>(() => audio.obtenerPreferencias());
  const [run] = useState(() => {
    const instancia = new Run();
    instancia.alSonar = (efecto, racha) => audio.reproducirEfecto(efecto, racha);
    return instancia;
  });
  const [input] = useState<Input>({ left: false, right: false, jump: false });
  const [, render] = useState(0);
  const [ranking, showRanking] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);
  const [player, setPlayer] = useState('');
  const [saveId, setSaveId] = useState('');
  const [saved, setSaved] = useState<RankingEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState<{ next: boolean; error?: string } | null>(null);
  const [sprites, setSprites] = useState<CodySprites | null>(null);
  const now = performance.now();
  const home = run.phase === 'home';
  const completed = run.phase === 'won' || run.phase === 'lost';
  const elapsed = run.elapsed(now);
  const refresh = useCallback(() => render((count) => count + 1), []);
  const resetInput = useCallback(() => { input.left = false; input.right = false; input.jump = false; }, [input]);
  const alternarMusica = useCallback(() => setPrefsAudio(audio.alternarMusica()), [audio]);
  const alternarEfectos = useCallback(() => setPrefsAudio(audio.alternarEfectos()), [audio]);

  useEffect(() => {
    const desbloquearPrimerGesto = () => audio.desbloquear();
    window.addEventListener('click', desbloquearPrimerGesto, { once: true });
    window.addEventListener('keydown', desbloquearPrimerGesto, { once: true });
    return () => {
      window.removeEventListener('click', desbloquearPrimerGesto);
      window.removeEventListener('keydown', desbloquearPrimerGesto);
      audio.destruir();
    };
  }, [audio]);

  useEffect(() => {
    if (loading) {
      audio.sincronizarMusica(false, 'nivel', run.levelIndex, false);
      return;
    }
    if (home) {
      audio.sincronizarMusica(true, 'inicio', 0, ranking);
      return;
    }
    const musicaEnPartida = !confirmHome && (run.phase === 'playing' || run.phase === 'quiz' || run.phase === 'feedback');
    const atenuada = run.phase === 'quiz' || run.phase === 'feedback';
    audio.sincronizarMusica(musicaEnPartida, 'nivel', run.levelIndex, atenuada);
  }, [audio, confirmHome, home, loading, prefsAudio.musicaActiva, ranking, run.levelIndex, run.phase]);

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
      if (loading) return;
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
  }, [answer, confirmHome, input, loading, ranking, resetInput, run]);

  async function prepareLevel(next: boolean) {
    audio.desbloquear();
    resetInput();
    setLoading({ next });
    try {
      const [, readySprites] = await Promise.all([
        loadWorld(),
        sprites ? Promise.resolve(sprites) : loadCodySprites(),
        new Promise<void>((resolve) => window.setTimeout(resolve, MIN_LOAD_MS)),
      ]);
      setSprites(readySprites);
      if (next) run.nextLevel();
      else {
        run.start(performance.now());
        setSaveId(crypto.randomUUID());
        setSaved(null);
        setError('');
      }
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      setLoading(null);
      refresh();
    } catch {
      setLoading({ next, error: 'No se pudieron cargar los elementos del nivel. Intenta de nuevo.' });
    }
  }

  const start = () => { void prepareLevel(false); };

  function goHome() {
    resetInput();
    run.phase = 'home';
    setConfirmHome(false);
    setLoading(null);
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

  if (loading) return <LoadingScreen label={loading.next ? LEVELS[run.levelIndex + 1].name : LEVELS[0].name}
    error={loading.error} retry={() => { void prepareLevel(loading.next); }} back={goHome} />;

  return <>
    {home ? <HomeScreen start={start} openRanking={() => showRanking(true)} audio={prefsAudio} alternarMusica={alternarMusica} alternarEfectos={alternarEfectos} alTocarCody={() => { audio.desbloquear(); audio.reproducirEfecto('moneda', 1); }} /> : <main className="play-screen" aria-label="Partida de Cody Cloud Jump">
      <header className="hud">
        <div className="hud-left">
          <button className="button game-back" type="button" onClick={() => {
            if (completed) goHome();
            else { resetInput(); setConfirmHome(true); }
          }}><ArrowLeft size={17} /> Inicio</button>
          <ControlesAudio audio={prefsAudio} alternarMusica={alternarMusica} alternarEfectos={alternarEfectos} compacto />
        </div>
        <div className="hud-level"><span>NIVEL {run.levelIndex + 1} / {LEVELS.length}</span><h1>{run.level.name}</h1></div>
        <div className="hud-data">
          <div className="hearts" aria-label={run.lives + ' vidas'} title={run.lives + ' vidas'}>{Array.from({ length: GAME.lives }, (_, i) => <span key={i} className={i < run.lives ? 'pixel-heart full' : 'pixel-heart'} />)}</div>
          <div className="hud-stat" aria-label="Puntaje"><Zap size={16} /><strong>{number.format(run.score)}</strong></div>
          <div className="hud-stat" aria-label="Racha"><strong>×{run.multiplier}</strong></div>
          <div className="hud-stat" aria-label="Tiempo"><Clock3 size={16} /><strong>{clock(elapsed)}</strong></div>
        </div>
      </header>
      <section className="game-stage" aria-label="Escenario del nivel">
        <div className="route-progress" aria-hidden="true"><div style={{ width: Math.max(0, Math.min(run.x / run.level.exit * 100, 100)) + '%' }} /></div>
        {sprites && <Suspense fallback={<div className="canvas-loading" role="status">Cargando escenario…</div>}>
          <PixelWorld run={run} input={input} paused={confirmHome} sprites={sprites} update={refresh} />
        </Suspense>}
        {run.power && <div className="power"><Zap size={16} /> {run.power} <strong>{Math.ceil(run.powerUntil - run.levelTime)} s</strong></div>}
        {run.phase === 'playing' && <TouchControls input={input} />}
      </section>
      <footer className="game-footer">
        <span className="game-keys"><kbd>A</kbd><kbd>D</kbd> Mover <span aria-hidden="true">·</span> <kbd>Espacio</kbd> Saltar</span>
        <span>Puertas AWS <strong>{run.nextGate} / {run.level.gates.length}</strong></span>
      </footer>
    </main>}

    {confirmHome && <Dialog title="Volver al inicio" close={() => setConfirmHome(false)}>
      <h2>¿Volver al inicio?</h2><p>Se cerrará la partida actual.</p>
      <div className="actions"><button type="button" className="button secondary" onClick={() => setConfirmHome(false)}>Seguir jugando</button><button type="button" className="button primary" onClick={goHome}>Volver al inicio</button></div>
    </Dialog>}
    {run.phase === 'quiz' && run.question && <Dialog title="Preguntas AWS">
      <div className="quiz-top">
        <div className="dialog-cody-row">
          <div className="dialog-icon"><Zap size={23} /></div>
          <img className="cody-modal-badge" src={CODY_SPRITE_URLS.curious} width="54" height="50" alt="Cody pensando" />
        </div>
        <div className={`timer ${run.quizRemaining(now) <= 5 ? 'urgent' : ''}`}><Clock3 size={17} /> {run.quizRemaining(now)} s</div>
      </div>
      <p className="eyebrow">PUERTA AWS {run.nextGate + 1} DE {run.level.gates.length}</p>
      <h2>{run.question.text}</h2>
      <div className="answers">{run.question.answers.map((option, i) => <button type="button" key={option} onClick={() => answer(i)}><span>{options[i]}</span>{option}<ChevronRight size={17} /></button>)}</div>
    </Dialog>}
    {run.phase === 'feedback' && run.feedback && <Dialog title="Resultado de la pregunta">
      <div className="dialog-cody-row">
        <div className={`dialog-icon ${run.feedback.correct ? 'success' : 'failure'}`}>{run.feedback.correct ? <Check size={24} /> : <Heart size={24} />}</div>
        <img className="cody-modal-badge" src={run.feedback.correct ? CODY_SPRITE_URLS.celebrate : CODY_SPRITE_URLS.hurt} width="54" height="50" alt={run.feedback.correct ? 'Cody celebrando' : 'Cody sorprendido'} />
      </div>
      <h2>{run.feedback.correct ? '¡Puente activado!' : run.feedback.timedOut ? 'Se acabó el tiempo' : 'Perdiste una vida'}</h2>
      <p>{run.feedback.explanation}</p>
      {run.feedback.correct && <p className="inline-power"><Zap size={17} /> {run.power}</p>}
      <button type="button" className="button primary" onClick={() => { resetInput(); run.continueQuiz(performance.now()); refresh(); }}>{run.feedback.correct ? 'Continuar' : run.lives ? 'Volver a intentar' : 'Ver resultado'} <ArrowRight size={17} /></button>
    </Dialog>}
    {run.phase === 'between' && <Dialog title="Nivel superado">
      <div className="dialog-cody-row">
        <div className="dialog-icon success"><Check size={24} /></div>
        <img className="cody-modal-badge" src={CODY_SPRITE_URLS.celebrate} width="54" height="50" alt="Cody celebrando el nivel" />
      </div>
      <p className="eyebrow">NIVEL {run.levelIndex + 1} COMPLETADO</p>
      <h2>{run.level.name}</h2><p>Siguiente nivel · {LEVELS[run.levelIndex + 1].name}</p>
      <button type="button" className="button primary" onClick={() => { void prepareLevel(true); }}>Siguiente nivel <ArrowRight size={17} /></button>
    </Dialog>}
    {completed && !ranking && <Dialog title={run.phase === 'won' ? 'Victoria' : 'Fin de la partida'} close={goHome}>
      <div className="dialog-cody-row">
        <div className={`dialog-icon ${run.phase === 'won' ? 'success' : 'failure'}`}>{run.phase === 'won' ? <Trophy size={24} /> : <Heart size={24} />}</div>
        <img className="cody-modal-badge" src={run.phase === 'won' ? CODY_SPRITE_URLS.celebrate : CODY_SPRITE_URLS.hurt} width="54" height="50" alt={run.phase === 'won' ? 'Cody victorioso' : 'Cody sorprendido'} />
      </div>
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
  </>;
}
