import { useEffect, useRef, useState } from 'react';
import { CODY_SPRITE_URLS } from './sprites';
import type { CodyGesture } from './run';

const HERO_WIDTH = 320;
const HERO_HEIGHT = 240;
const CIELO = ['#77bdf2', '#91cef8', '#abe0fc', '#ceeefe'] as const;
const ESTRELLAS = [
  [36, 30], [108, 19], [160, 14], [282, 22], [68, 60], [268, 78],
] as const;
const MONEDAS: readonly (readonly [x: number, y: number])[] = [
  [58, 128], [94, 106], [264, 122],
];

type SpritesPortada = Partial<Record<CodyGesture, HTMLImageElement>>;

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function nube(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, claro: string, sombra: string): void {
  rect(ctx, claro, x + size * 0.24, y, size * 0.28, size * 0.24);
  rect(ctx, claro, x + size * 0.09, y + size * 0.13, size * 0.65, size * 0.26);
  rect(ctx, claro, x, y + size * 0.22, size, size * 0.16);
  rect(ctx, sombra, x + size * 0.08, y + size * 0.36, size * 0.78, size * 0.055);
  rect(ctx, sombra, x + size * 0.67, y + size * 0.3, size * 0.3, size * 0.065);
}

function isla(ctx: CanvasRenderingContext2D, baseY: number): void {
  const x = 56;
  const width = 208;
  rect(ctx, '#473e67', x, baseY, width, 11);
  rect(ctx, '#b8ed82', x + 2, baseY + 1, width - 4, 4);
  rect(ctx, '#57b675', x + 2, baseY + 5, width - 4, 4);
  for (let i = 0; i < 6; i++) {
    const inset = Math.min(Math.floor(i * 10), 54);
    rect(ctx, '#473e67', x + inset, baseY + 10 + i * 5, width - inset * 2, 6);
    if (i < 5) {
      rect(ctx, '#a26667', x + inset + 3, baseY + 10 + i * 5, width - inset * 2 - 6, 4);
    }
  }
  for (let ix = 10; ix < width - 12; ix += 18) {
    rect(ctx, '#297a68', x + ix, baseY + 7, 4, 2);
    rect(ctx, '#ce8d6c', x + ix + 4, baseY + 14 + (ix % 10), 5, 2);
  }
}

function moneda(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const half = Math.round(3 + Math.abs(Math.cos(t * 2.8)) * 2.5);
  rect(ctx, '#975739', x - half, y - 5, half * 2, 11);
  rect(ctx, '#975739', x - half + 1, y - 6, half * 2 - 2, 13);
  rect(ctx, '#ffd665', x - half + 1, y - 4, half * 2 - 2, 9);
  rect(ctx, '#fff2ab', x - 1, y - 4, 2, 6);
}

function bandera(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const ondeo = Math.round(Math.sin(t * 4.5) * 1.5);
  rect(ctx, '#3b455f', x, y - 34, 3, 34);
  rect(ctx, '#ffd665', x, y - 36, 3, 3);
  rect(ctx, '#f67e82', x + 3, y - 34, 14, 7);
  rect(ctx, '#ffb29d', x + 9, y - 32 + ondeo, 10, 4);
}

interface HeroSceneProps {
  alTocarCody?: () => void;
}

/** Escena pixel-art animada en la portada con Cody interactivo. */
export default function HeroScene({ alTocarCody }: HeroSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoverRef = useRef(false);
  const saltoHastaRef = useRef(0);
  const [spritesListos, setSpritesListos] = useState<SpritesPortada>({});

  useEffect(() => {
    let activo = true;
    const gestos: readonly CodyGesture[] = ['idle', 'celebrate', 'jump', 'curious'];
    void Promise.all(
      gestos.map(async (gesto) => {
        const img = new Image();
        img.src = CODY_SPRITE_URLS[gesto];
        await img.decode();
        return [gesto, img] as const;
      }),
    ).then((pares) => {
      if (activo) setSpritesListos(Object.fromEntries(pares));
    }).catch((error: unknown) => {
      console.warn('No se pudieron cargar los sprites de portada:', error);
    });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    function dibujar(timestamp: number): void {
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      const t = timestamp / 1000;
      const factor = reducirMovimiento ? 0 : 1;

      CIELO.forEach((color, idx) => rect(ctx, color, 0, (HERO_HEIGHT * idx) / 4, HERO_WIDTH, Math.ceil(HERO_HEIGHT / 4)));

      // Sol dorado en la esquina superior derecha
      rect(ctx, '#fce7a3', 238, 22, 42, 48);
      rect(ctx, '#fce7a3', 232, 29, 54, 34);
      rect(ctx, '#fff1b5', 237, 52, 44, 4);

      // Estrellas titilantes
      ESTRELLAS.forEach(([sx, sy], idx) => {
        const brillo = reducirMovimiento || Math.sin(t * 2.5 + idx * 1.4) > -0.2;
        if (!brillo) return;
        rect(ctx, '#fff8ea', sx - 2, sy, 5, 1);
        rect(ctx, '#fff8ea', sx, sy - 2, 1, 5);
      });

      // Nubes flotando suavemente
      const n1 = ((t * 7 * factor) % (HERO_WIDTH + 90)) - 70;
      const n2 = ((t * 4.5 * factor + 160) % (HERO_WIDTH + 90)) - 70;
      nube(ctx, n1, 34, 64, '#f2fbff', '#c6dffc');
      nube(ctx, n2, 74, 52, '#f2fbff', '#c6dffc');
      nube(ctx, 210 + Math.sin(t * 0.4) * 8 * factor, 118, 66, '#eef7ff', '#c6dffc');

      // Silueta de nubes lejanas en la base
      for (let i = 0; i < 12; i++) {
        const alt = Math.round((Math.sin(i * 0.9) + 1.4) * 18);
        rect(ctx, '#aec5f2', i * 28, HERO_HEIGHT - alt - 16, 28, alt + 16);
      }
      nube(ctx, -18, 198, 86, '#9cb9eb', '#88a7de');
      nube(ctx, 240, 202, 82, '#9cb9eb', '#88a7de');

      const islaY = 166;
      isla(ctx, islaY);
      bandera(ctx, 232, islaY, t * factor);

      MONEDAS.forEach(([mx, my], idx) => {
        const flotar = Math.round(Math.sin(t * 2.4 + idx * 1.2) * 3.5 * factor);
        moneda(ctx, mx, my + flotar, t * factor + idx);
      });

      // Selección de gesto animado de Cody en la portada
      const enSalto = timestamp < saltoHastaRef.current;
      let gesto: CodyGesture = 'idle';
      let saltoOffset = 0;
      if (enSalto) {
        const progreso = 1 - (saltoHastaRef.current - timestamp) / 560;
        saltoOffset = Math.round(Math.sin(progreso * Math.PI) * 26);
        gesto = progreso < 0.55 ? 'jump' : 'celebrate';
      } else if (hoverRef.current) {
        gesto = 'curious';
      } else if (!reducirMovimiento && (t % 4.2) > 3.2) {
        gesto = 'celebrate';
      }

      const sprite = spritesListos[gesto] ?? spritesListos.idle;
      if (sprite) {
        const respiracion = Math.round(Math.sin(t * 3.6) * 2 * factor);
        const altura = 96;
        const ancho = Math.round((altura * sprite.width) / sprite.height);
        const cx = 158;
        const cy = islaY + 2 - saltoOffset - respiracion;

        // Sombra suave bajo Cody sobre la isla
        rect(ctx, '#297a68', cx - 26 + Math.round(saltoOffset * 0.25), islaY + 1, 52 - Math.round(saltoOffset * 0.5), 3);
        ctx.drawImage(sprite, Math.round(cx - ancho / 2), Math.round(cy - altura), ancho, altura);

        if (enSalto) {
          for (let i = 0; i < 4; i++) {
            const px = cx + (i - 1.5) * 20;
            const py = cy - altura - 8 - ((i % 2) * 6);
            rect(ctx, '#ffd665', px, py, 4, 4);
          }
        }
      }

      rafId = requestAnimationFrame(dibujar);
    }

    rafId = requestAnimationFrame(dibujar);
    return () => cancelAnimationFrame(rafId);
  }, [spritesListos]);

  function activarSalto(): void {
    saltoHastaRef.current = performance.now() + 560;
    alTocarCody?.();
  }

  return (
    <canvas
      ref={canvasRef}
      width={HERO_WIDTH}
      height={HERO_HEIGHT}
      className="hero-canvas"
      role="img"
      tabIndex={0}
      aria-label="Cody animado saludando sobre una isla flotante en el cielo. Haz clic para verlo saltar."
      onPointerEnter={() => { hoverRef.current = true; }}
      onPointerLeave={() => { hoverRef.current = false; }}
      onClick={activarSalto}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activarSalto();
        }
      }}
    />
  );
}
