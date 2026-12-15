import { compareEntries, readEntry, readSubmission, RANKING } from '../../shared/ranking';
import type { RankingEntry, Submission } from '../../shared/ranking';

const api = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const STORAGE_KEY = 'cody-cloud-jump/ranking/v1';
const REQUEST_TIMEOUT = 9_000;
export const rankingIsGlobal = Boolean(api);

function readList(value: unknown): RankingEntry[] {
  if (!Array.isArray(value)) throw new Error('El ranking devolvió un formato que no se reconoce.');
  return value.map(readEntry).sort(compareEntries).slice(0, RANKING.size);
}

function localEntries(): RankingEntry[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try { return readList(JSON.parse(stored)); }
  catch { return []; }
}

async function request(method: 'GET' | 'POST', body?: Submission, id?: string): Promise<unknown> {
  let result: Response;
  try {
    result = await fetch(`${api}/ranking`, {
      method,
      ...(body && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id ?? '' } }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
  } catch {
    throw new Error('No se pudo conectar con el ranking. Revisa tu conexión e inténtalo de nuevo.');
  }
  const data: unknown = await result.json().catch(() => null);
  if (!result.ok) {
    if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') throw new Error(data.error);
    if (result.status === 429) throw new Error('Hay muchas solicitudes al ranking. Inténtalo en unos segundos.');
    throw new Error('El servicio de ranking no respondió correctamente.');
  }
  return data;
}

export async function getRanking(): Promise<RankingEntry[]> {
  if (rankingIsGlobal) return readList(await request('GET'));
  try { return localEntries(); }
  catch { throw new Error('El navegador bloqueó el acceso al ranking de este dispositivo.'); }
}

export async function submitScore(input: Submission, id: string): Promise<RankingEntry> {
  const submission = readSubmission(input);
  if (rankingIsGlobal) return readEntry(await request('POST', submission, id));
  const entry: RankingEntry = { ...submission, id, fechaIso: new Date().toISOString() };
  try {
    const entries = localEntries();
    const saved = entries.find((row) => row.id === id);
    if (saved) return saved;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...entries, entry].sort(compareEntries).slice(0, RANKING.size)));
    return entry;
  } catch { throw new Error('No se pudo guardar la partida en el almacenamiento del navegador.'); }
}
