import { useEffect, useRef } from 'react';
import { GAME, platformOffset } from './config';
import type { Platform } from './config';
import type { CodyGesture, Input, Run } from './run';

export type CodySprites = Record<CodyGesture, HTMLImageElement>;

const SCREEN_HEIGHT = 264;
const UNITS_VISIBLE_Y = 9.5;
const GROUND_LINE = 0.7;
const FOLLOW_SPEED = 8;
const BURST_DURATION_MS = 420;

const PALETTES = [
  { sky: ['#77bdf2', '#91cef8', '#abe0fc', '#ceeefe'], cloud: '#f2fbff', cloudShade: '#c6dffc', far: '#aec5f2', near: '#8eafe6', hill: '#89a3dc', soil: '#a26667', texture: '#ce8d6c', edge: '#473e67', top: '#b8ed82', grass: '#57b675', darkGrass: '#297a68' },
  { sky: ['#6dabc9', '#83c4db', '#a0dce1', '#d5f5e9'], cloud: '#f2fffa', cloudShade: '#bce4e5', far: '#a0ccd4', near: '#68afbe', hill: '#5893a4', soil: '#666c91', texture: '#9b9bb2', edge: '#364461', top: '#abeff5', grass: '#61c4ce', darkGrass: '#367f9a' },
  { sky: ['#262c62', '#3c4381', '#684e9c', '#a278c0'], cloud: '#c3b4ee', cloudShade: '#9b86ce', far: '#685eaa', near: '#554e9c', hill: '#433d80', soil: '#685982', texture: '#9e78ab', edge: '#302e59', top: '#f8bffb', grass: '#d78fe4', darkGrass: '#925bb6' },
] as const;

type Palette = (typeof PALETTES)[number];
type Point = readonly [x: number, y: number];

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, width: number, height: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

function steppedCloud(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, a: string, b: string) {
  rect(ctx, a, x + size * 0.24, y, size * 0.28, size * 0.24);
  rect(ctx, a, x + size * 0.09, y + size * 0.13, size * 0.65, size * 0.26);
  rect(ctx, a, x, y + size * 0.22, size, size * 0.16);
  rect(ctx, b, x + size * 0.08, y + size * 0.36, size * 0.78, size * 0.055);
  rect(ctx, b, x + size * 0.67, y + size * 0.30, size * 0.30, size * 0.065);
}

function stepMountains(ctx: CanvasRenderingContext2D, width: number, height: number, scroll: number, color: string, tile: number, floor: number) {
  const first = Math.floor(scroll / tile);
  for (let i = first; i * tile - scroll < width; i++) {
    const altitude = Math.round((Math.cos(i * 1.13) + Math.sin(i * 0.55) + 2.3) * 3.3) * 3;
    rect(ctx, color, i * tile - scroll, floor - altitude, tile, height - floor + altitude);
  }
}

function backdrop(ctx: CanvasRenderingContext2D, w: number, h: number, camera: number, theme: Palette, level: number) {
  theme.sky.forEach((color, i) => rect(ctx, color, 0, h * i / 4, w, Math.ceil(h / 4)));
  const sun = w * 0.76;
  const sunColor = level === 2 ? '#f8d9f3' : '#fce7a3';
  rect(ctx, sunColor, sun - 15, 22, 30, 41);
  rect(ctx, sunColor, sun - 20, 28, 40, 29);
  rect(ctx, level === 2 ? '#dcbae8' : '#fff1b5', sun - 16, 50, 32, 3);

  if (level === 2) {
    for (let i = 0; i < 22; i++) {
      const sx = (i * 79 % w + w) % w;
      const sy = 8 + (i * 31 % 78);
      rect(ctx, '#d4c1f2', sx, sy, i % 3 === 0 ? 2 : 1, 1);
    }
  }
  const spacing = 102;
  const scroll = camera * 4.1;
  for (let i = Math.floor((scroll - spacing) / spacing); i * spacing - scroll < w; i++) {
    const cloudY = 18 + ((i * 41 % 72) + 72) % 72;
    steppedCloud(ctx, i * spacing - scroll, cloudY, i % 2 === 0 ? 52 : 68, theme.cloud, theme.cloudShade);
  }
  stepMountains(ctx, w, h, camera * 2.0, theme.far, 17, h * 0.74);
  stepMountains(ctx, w, h, camera * 3.9 + 14, theme.near, 12, h * 0.92);
  stepMountains(ctx, w, h, camera * 6.2 + 48, theme.hill, 21, h * 1.11);
  for (let x = -64 - ((camera * 7) % 106); x < w; x += 106) {
    steppedCloud(ctx, x, h - 27, 61, theme.near, theme.far);
  }
}

function island(ctx: CanvasRenderingContext2D, platform: Platform, x: number, y: number, width: number, run: Run, theme: Palette) {
  if (platform.bridge !== undefined) {
    const open = platform.bridge < run.nextGate;
    for (let xOffset = 0; xOffset < width; xOffset += 7) {
      const segment = Math.min(width - xOffset, 6);
      rect(ctx, open ? '#234b5a' : theme.darkGrass, x + xOffset, y, segment, open ? 8 : 2);
      if (open) rect(ctx, '#7bead8', x + xOffset, y, segment, 3);
    }
    return;
  }
  const moving = Boolean(platform.moving);
  const top = moving ? '#bceafb' : theme.top;
  const grass = moving ? '#62aaca' : theme.grass;
  rect(ctx, theme.edge, x, y, width, 10);
  rect(ctx, top, x + 1, y + 1, width - 2, 3);
  rect(ctx, grass, x + 1, y + 4, width - 2, 4);
  const steps = moving ? 2 : 7;
  for (let i = 0; i < steps; i++) {
    const inset = Math.min(Math.floor(i * 3.4), Math.floor(width * 0.26));
    rect(ctx, theme.edge, x + inset, y + 8 + i * 3, width - inset * 2, 4);
    if (i < steps - 1) rect(ctx, theme.soil, x + inset + 2, y + 8 + i * 3, width - inset * 2 - 4, 3);
  }
  for (let ix = 5; ix < width - 4; ix += 9) {
    rect(ctx, theme.darkGrass, x + ix, y + 6, ix % 3 + 1, 2);
    rect(ctx, theme.texture, x + ix, y + 10 + (moving ? 0 : ix % 8), 3, 1);
  }
}

function coin(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const half = Math.round(2.5 + Math.abs(Math.cos(time * 3.2)) * 2);
  rect(ctx, '#975739', x - half, y - 4, half * 2, 9);
  rect(ctx, '#975739', x - half + 1, y - 5, half * 2 - 2, 11);
  rect(ctx, '#ffd665', x - half + 1, y - 3, half * 2 - 2, 7);
  rect(ctx, '#fff2ab', x - 1, y - 3, 1, 5);
}

function portal(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean, clear: boolean, finish: boolean) {
  const rim = clear || finish ? '#a8ee8b' : active ? '#ffdf8c' : '#9cb2c9';
  const edge = clear || finish ? '#2b6b5b' : '#4a4a73';
  rect(ctx, edge, x - 13, y - 3, 26, 4);
  rect(ctx, edge, x - 10, y - 33, 20, 30);
  rect(ctx, edge, x - 7, y - 37, 14, 4);
  rect(ctx, rim, x - 8, y - 32, 16, 28);
  rect(ctx, rim, x - 5, y - 35, 10, 5);
  rect(ctx, clear || finish ? '#448b77' : '#665da4', x - 5, y - 28, 10, 24);
  rect(ctx, rim, x - 1, y - 27, 3, 7);
  rect(ctx, rim, x - 3, y - 25, 7, 3);
  if (finish) {
    rect(ctx, '#3b455f', x + 12, y - 32, 2, 31);
    rect(ctx, '#f67e82', x + 14, y - 31, 11, 6);
    rect(ctx, '#ffb29d', x + 14, y - 24, 7, 2);
  }
}

function paintBursts(ctx: CanvasRenderingContext2D, run: Run, screenX: (x: number) => number, screenY: (y: number) => number, meter: number, timestamp: number) {
  run.bursts = run.bursts.filter((burst) => timestamp - burst.at < BURST_DURATION_MS);
  for (const burst of run.bursts) {
    const progress = (timestamp - burst.at) / BURST_DURATION_MS;
    const bx = screenX(burst.x);
    const by = screenY(burst.y);
    const spread = Math.round((0.15 + progress * 0.65) * meter);
    const size = Math.max(2, Math.round((1 - progress * 0.6) * 3));
    if (burst.kind === 'coin') {
      const colors = ['#ffd665', '#fff2ab', '#ffdf8c'];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + progress * 1.4;
        const px = bx + Math.cos(angle) * spread;
        const py = by - Math.sin(angle) * spread - progress * 6;
        rect(ctx, colors[i % colors.length], px, py, size, size);
      }
    } else {
      const count = burst.kind === 'jump' ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const side = i - (count - 1) / 2;
        const px = bx + side * (spread * 0.65);
        const py = by - Math.sin(progress * Math.PI) * 5 - 2;
        rect(ctx, i % 2 === 0 ? '#f2fbff' : '#c6dffc', px, py, size + 1, size);
      }
    }
  }
}

function paintReactionBadge(ctx: CanvasRenderingContext2D, x: number, topY: number, gesture: CodyGesture, coinActive: boolean, elapsed: number) {
  if (coinActive) {
    const floatY = topY - 7 - Math.round(Math.sin(elapsed * 18) * 2);
    rect(ctx, '#473e67', x - 5, floatY - 5, 10, 10);
    rect(ctx, '#ffd665', x - 4, floatY - 4, 8, 8);
    rect(ctx, '#fff8ea', x - 1, floatY - 3, 2, 6);
    rect(ctx, '#fff8ea', x - 3, floatY - 1, 6, 2);
    return;
  }
  if (gesture === 'curious') {
    const floatY = topY - 8 - Math.round(Math.sin(elapsed * 7) * 2);
    rect(ctx, '#202544', x - 6, floatY - 7, 12, 12);
    rect(ctx, '#fff8ea', x - 5, floatY - 6, 10, 10);
    rect(ctx, '#4145ad', x - 2, floatY - 4, 4, 2);
    rect(ctx, '#4145ad', x, floatY - 2, 2, 2);
    rect(ctx, '#4145ad', x - 1, floatY, 2, 2);
    rect(ctx, '#4145ad', x - 1, floatY + 3, 2, 1);
  }
}

function paintCody(ctx: CanvasRenderingContext2D, sprites: CodySprites, point: Point, meter: number, facing: number, run: Run, input: Input, timestamp: number) {
  const [x, y] = point;
  const elapsed = timestamp / 1000;
  const gesture = run.gesture(input, timestamp);
  const sprite = sprites[gesture] ?? sprites.idle;
  const moving = run.phase === 'playing' && (input.left !== input.right || Math.abs(run.vx) > 0.3);
  const posing = timestamp < run.animationUntil;
  const celebration = posing && run.animation === 'celebrate';
  const wiggle = gesture === 'hurt' ? Math.round(Math.sin(elapsed * 54) * 2.5) : 0;
  let bob = run.grounded ? Math.round((1 + Math.sin(elapsed * (moving ? 18 : 4.2))) * (moving ? 1.5 : 0.6)) : 0;
  if (celebration) bob += Math.round(Math.sin(Math.PI * (run.animationUntil - timestamp) / (GAME.feedbackSeconds * 1000)) * 11);
  const height = Math.round(meter * (gesture === 'jump' || gesture === 'celebrate' ? 1.92 : 1.78));
  const width = Math.round(height * sprite.width / sprite.height);

  if (run.power === 'Escudo IAM') {
    const pulse = 0.2 + Math.sin(elapsed * 8) * 0.08;
    ctx.globalAlpha = pulse;
    rect(ctx, '#d3ff9e', x - width * 0.56, y - height - 4, width * 1.12, height + 4);
    ctx.globalAlpha = 0.75;
    rect(ctx, '#e9fb8b', x - width * 0.58, y - height - 5, width * 1.16, 2);
    rect(ctx, '#e9fb8b', x - width * 0.58, y - 1, width * 1.16, 2);
    ctx.globalAlpha = 1;
  } else if (run.power === 'Doble salto Lambda' && !run.grounded) {
    ctx.globalAlpha = 0.65;
    rect(ctx, '#9bf6ff', x - 4, y + 2, 3, 3);
    rect(ctx, '#c4f091', x + 2, y + 5, 2, 2);
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(Math.round(x + wiggle), Math.round(y - bob));
  ctx.scale(facing, 1);
  if (moving && run.grounded) ctx.rotate(0.045);
  ctx.drawImage(sprite, -Math.round(width * 0.5), -height + 2, width, height);
  ctx.restore();

  paintReactionBadge(ctx, Math.round(x), Math.round(y - bob - height), gesture, timestamp < run.coinReactionUntil, elapsed);
}

interface WorldProps { run: Run; input: Input; paused: boolean; sprites: CodySprites; update: () => void }

export default function PixelWorld({ run, input, paused, sprites, update }: WorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pauseRef = useRef(paused);
  useEffect(() => { pauseRef.current = paused; }, [paused]);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext('2d', { alpha: false });
    if (!surface || !ctx) return;
    let previous = performance.now();
    let camera = run.x;
    let cameraY = run.y;
    let facing = 1;
    let levelIndex = run.levelIndex;
    let animation = 0;

    const resize = new ResizeObserver(([entry]) => {
      if (entry.contentRect.height === 0) return;
      surface.width = Math.max(1, Math.round(SCREEN_HEIGHT * entry.contentRect.width / entry.contentRect.height));
      surface.height = SCREEN_HEIGHT;
      ctx.imageSmoothingEnabled = false;
    });
    resize.observe(surface);

    function draw(timestamp: number) {
      if (!surface || !ctx) return;
      const dt = Math.min(GAME.maxFrame, (timestamp - previous) / 1000);
      previous = timestamp;
      const phase = run.phase;
      if (!pauseRef.current) run.frame(dt, input, timestamp);
      if (phase !== run.phase) update();
      if (run.phase === 'playing' && input.left !== input.right) facing = input.right ? 1 : -1;
      else if (Math.abs(run.vx) > 0.3) facing = Math.sign(run.vx);
      const collisionHeight = Math.max(-1.5, Math.min(2.6, run.y));
      if (levelIndex !== run.levelIndex || Math.abs(camera - run.x) > 5) {
        [camera, cameraY, levelIndex] = [run.x, collisionHeight, run.levelIndex];
        facing = 1;
      }
      const follow = 1 - Math.exp(-dt * FOLLOW_SPEED);
      camera += (run.x - camera) * follow;
      cameraY += (collisionHeight - cameraY) * follow;
      const w = surface.width;
      const h = surface.height;
      const meter = h / UNITS_VISIBLE_Y;
      const screenX = (x: number) => Math.round(w * 0.3 + (x - camera) * meter);
      const screenY = (y: number) => Math.round(h * GROUND_LINE - (y - cameraY * 0.6) * meter);
      const theme = PALETTES[run.levelIndex];
      backdrop(ctx, w, h, camera, theme, run.levelIndex);
      for (const platform of run.level.platforms) {
        const left = screenX(platform.from);
        const right = screenX(platform.to);
        if (left < w && right > 0) {
          island(ctx, platform, left, screenY(platform.y + platformOffset(platform, run.levelTime)), right - left, run, theme);
        }
      }
      run.level.coins.forEach(([x, y], index) => {
        if (!run.coins.has(index)) {
          coin(ctx, screenX(x), screenY(y) + Math.round(Math.sin(timestamp / 410 + index) * 2), timestamp / 1000 + index);
        }
      });
      const yAt = (x: number) => run.level.platforms.find((platform) => x >= platform.from && x <= platform.to)?.y ?? 0;
      run.level.gates.forEach((x, index) => portal(ctx, screenX(x + 0.4), screenY(yAt(x)), index === run.nextGate, index < run.nextGate, false));
      portal(ctx, screenX(run.level.exit), screenY(yAt(run.level.exit)), true, false, true);
      paintBursts(ctx, run, screenX, screenY, meter, timestamp);
      paintCody(ctx, sprites, [screenX(run.x), screenY(run.y)], meter, facing, run, input, timestamp);
      animation = requestAnimationFrame(draw);
    }

    animation = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(animation); resize.disconnect(); };
  }, [input, run, sprites, update]);

  return <canvas ref={canvas} className="pixel-world" aria-label="Escenario 2D de plataformas" role="img" />;
}
