export const GAME = {
  lives: 3,
  speed: 7.2,
  acceleration: 44,
  gravity: 26,
  jumpSpeed: 10.7,
  airJumpSpeed: 9.5,
  fixedStep: 1 / 120,
  maxFrame: 0.1,
  halfWidth: 0.34,
  fallY: -5.5,
  coyoteTime: 0.10,
  jumpBuffer: 0.13,
  powerSeconds: 20,
  feedbackSeconds: 0.85,
  quizSeconds: 15,
  coinPoints: 35,
  distancePoints: 4,
  quizPoints: 150,
  finishPoints: 250,
  maxMultiplier: 4,
} as const;

export interface Platform {
  from: number;
  to: number;
  y: number;
  moving?: { amplitude: number; frequency: number };
  bridge?: number;
}

interface Level {
  name: string;
  shortName: string;
  color: string;
  accent: string;
  platforms: readonly Platform[];
  gates: readonly number[];
  coins: readonly (readonly [x: number, y: number])[];
  exit: number;
}

export const LEVELS: readonly Level[] = [
  {
    name: 'Cómputo y Serverless', shortName: 'Cómputo', color: '#7364bd', accent: '#a994ff',
    platforms: [
      { from: -3.5, to: 9, y: 0 }, { from: 9, to: 13, y: 0, bridge: 0 },
      { from: 13, to: 18, y: 0 }, { from: 20.1, to: 30, y: 0.45 },
      { from: 30, to: 34, y: 0.45, bridge: 1 }, { from: 34, to: 41, y: 0.45 },
      { from: 43.5, to: 54, y: 0.72 }, { from: 54, to: 58, y: 0.72, bridge: 2 },
      { from: 58, to: 65, y: 0.72 },
    ],
    gates: [7, 28, 52], coins: [[3, 0.9], [5, 0.9], [16, 0.9], [19, 1.8], [24, 1.35], [38, 1.35], [42, 2.25], [48, 1.62], [61, 1.62]], exit: 63,
  },
  {
    name: 'Datos y Almacenamiento', shortName: 'Datos', color: '#467dba', accent: '#65dcfb',
    platforms: [
      { from: -3.5, to: 9, y: 0 }, { from: 9, to: 13, y: 0, bridge: 0 },
      { from: 13, to: 18, y: 0 }, { from: 19.3, to: 23.1, y: 0.28, moving: { amplitude: 0.55, frequency: 2 } },
      { from: 24.6, to: 32, y: 0.8 }, { from: 32, to: 36, y: 0.8, bridge: 1 },
      { from: 36, to: 42, y: 0.8 }, { from: 43.7, to: 47.6, y: 1, moving: { amplitude: 0.65, frequency: 2.4 } },
      { from: 49.2, to: 57, y: 0.35 }, { from: 57, to: 61, y: 0.35, bridge: 2 },
      { from: 61, to: 68, y: 0.35 },
    ],
    gates: [7, 30, 55], coins: [[3, 0.9], [6, 0.9], [15, 0.9], [21, 2], [28, 1.7], [39, 1.7], [46, 2.5], [53, 1.25], [64, 1.25]], exit: 66,
  },
  {
    name: 'Redes, Seguridad e IA', shortName: 'Redes e IA', color: '#9a5ab6', accent: '#f3a2ff',
    platforms: [
      { from: -3.5, to: 9, y: 0 }, { from: 9, to: 13, y: 0, bridge: 0 },
      { from: 13, to: 17.5, y: 0 }, { from: 20.3, to: 24.2, y: 0.8 }, { from: 26.6, to: 34, y: 1.28 },
      { from: 34, to: 38, y: 1.28, bridge: 1 }, { from: 38, to: 42, y: 1.28 },
      { from: 44.7, to: 48.8, y: 0.78, moving: { amplitude: 0.65, frequency: 2 } },
      { from: 51.3, to: 58, y: 1.33 }, { from: 58, to: 62, y: 1.33, bridge: 2 },
      { from: 62, to: 66, y: 1.33 }, { from: 66, to: 69, y: 1.33, bridge: 3 },
      { from: 69, to: 72, y: 1.33 }, { from: 75, to: 84, y: 2.12 },
    ],
    gates: [7, 32, 56, 64], coins: [[4, 0.9], [7, 0.9], [15, 0.9], [21, 2.3], [29, 2.18], [40, 2.18], [46, 2.6], [54, 2.23], [64, 2.23], [78, 3.02]], exit: 82,
  },
];

export function platformOffset(platform: Platform, time: number): number {
  return platform.moving ? Math.sin(time * platform.moving.frequency) * platform.moving.amplitude : 0;
}
