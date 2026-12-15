import { GAME, LEVELS, platformOffset } from './config';
import type { EfectoSonido } from './audio';
import { gateQuestion } from './questions';
import type { Question } from './questions';

export type Phase = 'home' | 'playing' | 'quiz' | 'feedback' | 'between' | 'won' | 'lost';
export type CodyGesture = 'idle' | 'run1' | 'run2' | 'jump' | 'fall' | 'celebrate' | 'hurt' | 'curious';
type Power = 'Doble salto Lambda' | 'Escudo IAM';
export interface Input { left: boolean; right: boolean; jump: boolean }
export interface WorldBurst { x: number; y: number; at: number; kind: 'coin' | 'jump' | 'land' }

export class Run {
  phase: Phase = 'home';
  levelIndex = 0;
  lives: number = GAME.lives;
  score = 0;
  streak = 0;
  startedAt = 0;
  endedAt = 0;
  x = 0.4;
  y = 0;
  vx = 0;
  vy = 0;
  grounded = true;
  levelTime = 0;
  safe = { x: 0.4, y: 0 };
  nextGate = 0;
  attempts = 0;
  coins = new Set<number>();
  power: Power | null = null;
  powerUntil = 0;
  animationUntil = 0;
  animation: 'celebrate' | 'hurt' = 'celebrate';
  coinReactionUntil = 0;
  bursts: WorldBurst[] = [];
  quizUntil = 0;
  alSonar?: (efecto: EfectoSonido, racha: number) => void;
  question: Question | null = null;
  feedback: { correct: boolean; explanation: string; timedOut: boolean } | null = null;
  private accumulator = 0;
  private coyote = 0;
  private buffer = 0;
  private airJumpUsed = false;
  private furthest = 0;

  get level() { return LEVELS[this.levelIndex]; }
  get multiplier() { return Math.min(this.streak + 1, GAME.maxMultiplier); }

  start(now: number) {
    const alSonar = this.alSonar;
    Object.assign(this, new Run());
    this.alSonar = alSonar;
    this.phase = 'playing';
    this.startedAt = now;
  }

  nextLevel() {
    if (this.phase !== 'between') return;
    this.levelIndex++;
    this.x = 0.4;
    this.y = 0;
    this.safe = { x: this.x, y: this.y };
    this.levelTime = 0;
    this.nextGate = 0;
    this.attempts = 0;
    this.coins.clear();
    this.bursts = [];
    this.coinReactionUntil = 0;
    this.powerUntil = 0;
    this.power = null;
    this.furthest = 0;
    this.respawn();
    this.phase = 'playing';
  }

  elapsed(now: number) {
    return this.startedAt ? Math.max(1, Math.floor(((this.endedAt || now) - this.startedAt) / 1000)) : 0;
  }

  quizRemaining(now: number) { return Math.max(0, Math.ceil((this.quizUntil - now) / 1000)); }

  tickClock(now: number) {
    if (this.phase === 'quiz' && now >= this.quizUntil) this.answer(null, now);
  }

  frame(dt: number, input: Input, now: number) {
    if (this.phase !== 'playing') return;
    if (input.jump) {
      this.buffer = GAME.jumpBuffer;
      input.jump = false;
    }
    this.accumulator += Math.min(dt, GAME.maxFrame);
    while (this.accumulator >= GAME.fixedStep && this.phase === 'playing') {
      this.accumulator -= GAME.fixedStep;
      this.step(GAME.fixedStep, input, now);
    }
  }

  answer(choice: number | null, now: number) {
    if (this.phase !== 'quiz' || !this.question) return;
    const timedOut = choice === null || now >= this.quizUntil;
    const correct = !timedOut && choice === this.question.correct;
    this.feedback = { correct, explanation: this.question.explanation, timedOut };
    this.animation = correct ? 'celebrate' : 'hurt';
    this.animationUntil = now + GAME.feedbackSeconds * 1000;
    if (correct) {
      const gate = this.nextGate;
      this.nextGate++;
      this.attempts = 0;
      this.streak++;
      this.score += GAME.quizPoints * Math.min(this.streak, GAME.maxMultiplier);
      this.power = (gate + this.levelIndex) % 2 === 0 ? 'Doble salto Lambda' : 'Escudo IAM';
      this.powerUntil = this.levelTime + GAME.powerSeconds;
      this.safe = { x: this.x, y: this.y };
    } else {
      this.attempts++;
      this.streak = 0;
      this.lives--;
      if (!this.lives) this.endedAt = now;
    }
    this.alSonar?.(correct ? 'acierto' : 'fallo', this.multiplier);
    this.phase = 'feedback';
  }

  continueQuiz(now: number) {
    if (this.phase !== 'feedback') return;
    if (!this.lives) {
      this.phase = 'lost';
    } else if (this.feedback?.correct) {
      this.phase = 'playing';
      this.animationUntil = now + GAME.feedbackSeconds * 1000;
    } else {
      this.openQuiz(now);
    }
  }

  gesture(input: Input, now: number): CodyGesture {
    if (now < this.animationUntil) return this.animation;
    if (this.phase === 'quiz') return 'curious';
    if (this.phase === 'won') return 'celebrate';
    if (this.phase === 'lost') return 'hurt';
    if (now < this.coinReactionUntil) return 'celebrate';
    if (!this.grounded) return this.vy >= 0 ? 'jump' : 'fall';
    if ((input.left !== input.right) || Math.abs(this.vx) > 0.35) {
      return Math.floor(now / 115) % 2 === 0 ? 'run1' : 'run2';
    }
    const gateX = this.level.gates[this.nextGate];
    if (gateX !== undefined && Math.abs(gateX - this.x) < GAME.gateProximity) return 'curious';
    if (Math.abs(this.level.exit - this.x) < GAME.exitProximity) return 'celebrate';
    return 'idle';
  }

  private pushBurst(kind: WorldBurst['kind'], x: number, y: number, now: number) {
    this.bursts.push({ kind, x, y, at: now });
    if (this.bursts.length > 16) this.bursts.shift();
  }

  private respawn() {
    this.x = this.safe.x;
    this.y = this.safe.y;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.accumulator = 0;
    this.coyote = 0;
    this.buffer = 0;
    this.airJumpUsed = false;
  }

  private openQuiz(now: number) {
    this.question = gateQuestion(this.levelIndex, this.nextGate, this.attempts);
    this.quizUntil = now + GAME.quizSeconds * 1000;
    this.alSonar?.('puerta', this.multiplier);
    this.phase = 'quiz';
  }

  private fall(now: number) {
    this.animation = 'hurt';
    this.animationUntil = now + GAME.feedbackSeconds * 1000;
    this.alSonar?.('fallo', 1);
    if (this.power === 'Escudo IAM') this.power = null;
    else {
      this.lives--;
      this.streak = 0;
    }
    if (this.lives) this.respawn();
    else {
      this.endedAt = now;
      this.phase = 'lost';
    }
  }

  private step(dt: number, input: Input, now: number) {
    this.levelTime += dt;
    if (this.levelTime >= this.powerUntil) this.power = null;
    this.coyote = this.grounded ? GAME.coyoteTime : Math.max(0, this.coyote - dt);
    if (this.buffer > 0) {
      if (this.coyote > 0 || (this.power === 'Doble salto Lambda' && !this.airJumpUsed)) {
        const esDobleSalto = this.coyote === 0;
        this.vy = esDobleSalto ? GAME.airJumpSpeed : GAME.jumpSpeed;
        this.airJumpUsed = esDobleSalto;
        this.coyote = 0;
        this.buffer = 0;
        this.pushBurst('jump', this.x, this.y, now);
        this.alSonar?.(esDobleSalto ? 'dobleSalto' : 'salto', this.multiplier);
      } else this.buffer -= dt;
    }

    const target = (Number(input.right) - Number(input.left)) * GAME.speed;
    this.vx += Math.sign(target - this.vx) * Math.min(Math.abs(target - this.vx), GAME.acceleration * dt);
    this.x = Math.max(-2.9, this.x + this.vx * dt);
    const previousY = this.y;
    const wasGrounded = this.grounded;
    this.vy -= GAME.gravity * dt;
    this.y += this.vy * dt;
    this.grounded = false;

    for (const platform of this.level.platforms) {
      if (platform.bridge !== undefined && platform.bridge >= this.nextGate) continue;
      const overlaps = this.x + GAME.halfWidth > platform.from && this.x - GAME.halfWidth < platform.to;
      if (!overlaps) continue;
      const y = platform.y + platformOffset(platform, this.levelTime);
      const lastY = platform.y + platformOffset(platform, this.levelTime - dt);
      if (this.vy <= 0 && previousY >= lastY - 0.001 && this.y <= y) {
        this.y = y;
        this.vy = 0;
        this.grounded = true;
        this.airJumpUsed = false;
        if (!wasGrounded) {
          this.pushBurst('land', this.x, y, now);
          this.alSonar?.('aterrizar', this.multiplier);
        }
        if (!platform.moving && platform.bridge === undefined && this.x > platform.from + 0.65 && this.x < platform.to - 0.65) {
          this.safe = { x: this.x, y };
        }
      }
    }

    if (this.y < GAME.fallY) {
      this.fall(now);
      return;
    }

    const gateX = this.level.gates[this.nextGate];
    if (gateX !== undefined && this.x >= gateX) {
      this.x = gateX;
      if (this.grounded) {
        this.vx = 0;
        this.openQuiz(now);
      }
    }

    const distance = Math.max(0, Math.floor(this.x));
    if (distance > this.furthest) {
      this.score += (distance - this.furthest) * GAME.distancePoints;
      this.furthest = distance;
    }
    this.level.coins.forEach(([x, y], index) => {
      if (!this.coins.has(index) && Math.abs(this.x - x) < 0.61 && Math.abs(this.y + 0.78 - y) < 0.71) {
        this.coins.add(index);
        this.score += GAME.coinPoints * this.multiplier;
        this.coinReactionUntil = now + GAME.coinReactionSeconds * 1000;
        this.pushBurst('coin', x, y, now);
        this.alSonar?.('moneda', this.multiplier);
      }
    });

    if (this.x >= this.level.exit && this.grounded) {
      this.score += GAME.finishPoints;
      const esVictoriaFinal = this.levelIndex === LEVELS.length - 1;
      this.alSonar?.(esVictoriaFinal ? 'victoria' : 'nivel', this.multiplier);
      if (esVictoriaFinal) {
        this.endedAt = now;
        this.phase = 'won';
      } else this.phase = 'between';
    }
  }
}
