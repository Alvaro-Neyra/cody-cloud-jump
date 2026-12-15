export const RANKING = {
  size: 10,
  maxName: 24,
  maxScore: 20_000,
  maxSeconds: 86_400,
  levels: 3,
} as const;

export interface Submission {
  nombreJugador: string;
  puntaje: number;
  tiempoSegundos: number;
  nivelAlcanzado: number;
}

export interface RankingEntry extends Submission {
  id: string;
  fechaIso: string;
}

function integerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

export function readSubmission(value: unknown): Submission {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Envía los datos de una partida en formato JSON.');
  }
  const { nombreJugador, puntaje, tiempoSegundos, nivelAlcanzado } = value as Record<string, unknown>;
  const name = typeof nombreJugador === 'string' ? nombreJugador.trim() : '';
  if (!name || name.length > RANKING.maxName || /[\p{Cc}\p{Cf}]/u.test(name)) {
    throw new Error(`Escribe un nombre de 1 a ${RANKING.maxName} caracteres visibles.`);
  }
  if (!integerInRange(puntaje, 0, RANKING.maxScore)) throw new Error('El puntaje está fuera del rango permitido.');
  if (!integerInRange(tiempoSegundos, 1, RANKING.maxSeconds)) throw new Error('El tiempo de partida está fuera del rango permitido.');
  if (!integerInRange(nivelAlcanzado, 1, RANKING.levels)) throw new Error('El nivel alcanzado debe estar entre 1 y 3.');
  return { nombreJugador: name, puntaje, tiempoSegundos, nivelAlcanzado };
}

export function readEntry(value: unknown): RankingEntry {
  const submission = readSubmission(value);
  const { id, fechaIso } = value as Record<string, unknown>;
  if (typeof id !== 'string' || typeof fechaIso !== 'string' || !Number.isFinite(Date.parse(fechaIso))) {
    throw new Error('La entrada del ranking tiene un identificador o una fecha inválidos.');
  }
  return { ...submission, id, fechaIso };
}

export function compareEntries(a: RankingEntry, b: RankingEntry): number {
  return b.puntaje - a.puntaje || a.tiempoSegundos - b.tiempoSegundos || a.fechaIso.localeCompare(b.fechaIso) || a.id.localeCompare(b.id);
}
