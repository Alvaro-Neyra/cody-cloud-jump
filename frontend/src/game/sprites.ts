import celebrateUrl from '../assets/cody-celebrate.png';
import curiousUrl from '../assets/cody-curious.png';
import fallUrl from '../assets/cody-fall.png';
import hurtUrl from '../assets/cody-hurt.png';
import idleUrl from '../assets/cody-idle.png';
import jumpUrl from '../assets/cody-jump.png';
import run1Url from '../assets/cody-run1.png';
import run2Url from '../assets/cody-run2.png';
import type { CodySprites } from './PixelWorld';
import type { CodyGesture } from './run';

export const CODY_SPRITE_URLS: Record<CodyGesture, string> = {
  idle: idleUrl,
  run1: run1Url,
  run2: run2Url,
  jump: jumpUrl,
  fall: fallUrl,
  celebrate: celebrateUrl,
  hurt: hurtUrl,
  curious: curiousUrl,
};

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Precarga y decodifica todos los sprites reactivos de Cody. */
export async function loadCodySprites(): Promise<CodySprites> {
  const entries = await Promise.all(
    (Object.entries(CODY_SPRITE_URLS) as [CodyGesture, string][]).map(async ([gesture, url]) => [
      gesture,
      await loadImage(url),
    ] as const),
  );
  return Object.fromEntries(entries) as CodySprites;
}
