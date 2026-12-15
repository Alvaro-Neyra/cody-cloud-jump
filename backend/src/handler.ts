import { randomUUID } from 'node:crypto';
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { RANKING, readEntry, readSubmission } from '../../shared/ranking';
import type { RankingEntry, Submission } from '../../shared/ranking';

const BOARD = 'global';
const MAX_BODY_BYTES = 2048;
const UUID = /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const client = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 3 }));
const table = process.env.RANKING_TABLE;
const index = process.env.RANKING_INDEX;

function response(statusCode: number, data: unknown, cache = 'no-store'): APIGatewayProxyStructuredResultV2 {
  return { statusCode, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache }, body: JSON.stringify(data) };
}

function sortKey(entry: RankingEntry): string {
  const score = String(entry.puntaje).padStart(String(RANKING.maxScore).length, '0');
  const time = String(RANKING.maxSeconds - entry.tiempoSegundos).padStart(String(RANKING.maxSeconds).length, '0');
  return `${score}#${time}#${entry.id}`;
}

function sameSubmission(entry: RankingEntry, submission: Submission): boolean {
  return entry.nombreJugador === submission.nombreJugador && entry.puntaje === submission.puntaje &&
    entry.tiempoSegundos === submission.tiempoSegundos && entry.nivelAlcanzado === submission.nivelAlcanzado;
}

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    if (!table || !index) throw new Error('Faltan las variables de la tabla o el índice del ranking.');
    if (event.routeKey === 'GET /ranking') {
      const { Items = [] } = await client.send(new QueryCommand({
        TableName: table, IndexName: index, Limit: RANKING.size, ScanIndexForward: false,
        KeyConditionExpression: 'tablero = :global', ExpressionAttributeValues: { ':global': BOARD },
      }));
      return response(200, Items.map(readEntry));
    }
    if (event.routeKey !== 'POST /ranking') return response(404, { error: 'La ruta solicitada no existe.' });

    const body = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString('utf8') : event.body ?? '';
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) return response(413, { error: 'Los datos de la partida exceden el tamaño permitido.' });

    let submission: Submission;
    try {
      const value: unknown = JSON.parse(body);
      submission = readSubmission(value);
    } catch (error) {
      return response(400, { error: error instanceof SyntaxError ? 'El cuerpo de la solicitud debe ser JSON válido.' : error instanceof Error ? error.message : 'Los datos de la partida no son válidos.' });
    }

    const requestId = event.headers['idempotency-key'];
    if (requestId !== undefined && !UUID.test(requestId)) return response(400, { error: 'El identificador de partida debe ser un UUID válido.' });
    const entry: RankingEntry = { ...submission, id: requestId?.toLowerCase() ?? randomUUID(), fechaIso: new Date().toISOString() };
    try {
      await client.send(new PutCommand({
        TableName: table,
        Item: { ...entry, tablero: BOARD, orden: sortKey(entry) },
        ConditionExpression: 'attribute_not_exists(id)',
      }));
      return response(201, entry);
    } catch (error) {
      if (!(error instanceof ConditionalCheckFailedException)) throw error;
      const { Item } = await client.send(new GetCommand({ TableName: table, Key: { id: entry.id }, ConsistentRead: true }));
      if (!Item) throw new Error('No se pudo recuperar la partida registrada.');
      const saved = readEntry(Item);
      if (sameSubmission(saved, submission)) return response(200, saved);
      return response(409, { error: 'Esta partida ya se registró con otros datos.' });
    }
  } catch (error) {
    console.error('Error al procesar el ranking.', { requestId: event.requestContext.requestId, detail: error instanceof Error ? error.message : 'Error desconocido' });
    return response(503, { error: 'El ranking no está disponible en este momento. Intenta de nuevo.' });
  }
}
