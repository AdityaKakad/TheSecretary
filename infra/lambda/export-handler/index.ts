import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import {
  docClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  QueryCommand,
} from '../shared/db';
import { success, error } from '../shared/response';
import { getUserId } from '../shared/auth';

const EXPORTS_TABLE = process.env.EXPORTS_TABLE!;
const EXPORTS_BUCKET = process.env.EXPORTS_BUCKET!;
const CONVERSATIONS_TABLE = process.env.CONVERSATIONS_TABLE!;
const ACTION_ITEMS_TABLE = process.env.ACTION_ITEMS_TABLE!;
const PEOPLE_TABLE = process.env.PEOPLE_TABLE!;
const BRIEFINGS_TABLE = process.env.BRIEFINGS_TABLE!;

const s3 = new S3Client({});

export const handler = async (event: any) => {
  const userId = getUserId(event);
  if (!userId) return error('UNAUTHORIZED', 'Missing user identity', 401);

  const method = event.httpMethod;
  const resource = event.resource;

  try {
    if (method === 'POST' && resource === '/export/request') {
      return await requestExport(userId, event);
    }
    if (method === 'GET' && resource === '/export/{exportId}') {
      const exportId = event.pathParameters?.exportId;
      if (!exportId) return error('BAD_REQUEST', 'Missing exportId');
      return await getExportStatus(userId, exportId);
    }
    return error('NOT_FOUND', 'Route not found', 404);
  } catch (err: any) {
    console.log('export-handler error', err);
    return error('INTERNAL', err.message || 'Internal server error', 500);
  }
};

async function requestExport(userId: string, event: any) {
  const body = JSON.parse(event.body || '{}');
  const format = body.format || 'json';
  const exportId = uuidv4();
  const now = new Date().toISOString();

  await docClient.send(
    new PutCommand({
      TableName: EXPORTS_TABLE,
      Item: {
        userId,
        exportId,
        format,
        status: 'processing',
        createdAt: now,
        updatedAt: now,
      },
    })
  );

  const [conversations, actionItems, people, briefings] = await Promise.all([
    queryAllItems(CONVERSATIONS_TABLE, userId),
    queryAllItems(ACTION_ITEMS_TABLE, userId),
    queryAllItems(PEOPLE_TABLE, userId),
    queryAllItems(BRIEFINGS_TABLE, userId),
  ]);

  const exportData = { conversations, actionItems, people, briefings, exportedAt: now };

  let content: string;
  let contentType: string;
  let fileExtension: string;

  if (format === 'csv') {
    content = buildCsv(exportData);
    contentType = 'text/csv';
    fileExtension = 'csv';
  } else {
    content = JSON.stringify(exportData, null, 2);
    contentType = 'application/json';
    fileExtension = 'json';
  }

  const s3Key = `exports/${userId}/${exportId}.${fileExtension}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: EXPORTS_BUCKET,
      Key: s3Key,
      Body: content,
      ContentType: contentType,
    })
  );

  const downloadUrl = await getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: EXPORTS_BUCKET, Key: s3Key }),
    { expiresIn: 86400 }
  );

  const expiresAt = new Date(Date.now() + 86400 * 1000).toISOString();

  await docClient.send(
    new UpdateCommand({
      TableName: EXPORTS_TABLE,
      Key: { userId, exportId },
      UpdateExpression: 'SET #s = :status, downloadUrl = :url, expiresAt = :exp, updatedAt = :now',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: {
        ':status': 'ready',
        ':url': downloadUrl,
        ':exp': expiresAt,
        ':now': new Date().toISOString(),
      },
    })
  );

  return success({ exportId, status: 'ready', downloadUrl, expiresAt });
}

async function getExportStatus(userId: string, exportId: string) {
  const result = await docClient.send(
    new GetCommand({ TableName: EXPORTS_TABLE, Key: { userId, exportId } })
  );

  if (!result.Item) return error('NOT_FOUND', 'Export not found', 404);

  return success({
    exportId: result.Item.exportId,
    status: result.Item.status,
    downloadUrl: result.Item.downloadUrl || null,
    expiresAt: result.Item.expiresAt || null,
    createdAt: result.Item.createdAt,
  });
}

async function queryAllItems(tableName: string, userId: string): Promise<any[]> {
  const items: any[] = [];
  let lastKey: any = undefined;

  do {
    const result = await docClient.send(
      new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: { ':userId': userId },
        ExclusiveStartKey: lastKey,
      })
    );
    items.push(...(result.Items || []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);

  return items;
}

function buildCsv(data: any): string {
  const sections: string[] = [];

  for (const [key, items] of Object.entries(data)) {
    if (!Array.isArray(items) || items.length === 0) continue;
    const headers = Object.keys(items[0]);
    const rows = items.map((item: any) =>
      headers.map((h) => {
        const val = item[h];
        const str = typeof val === 'object' ? JSON.stringify(val) : String(val ?? '');
        return `"${str.replace(/"/g, '""')}"`;
      }).join(',')
    );
    sections.push(`--- ${key} ---\n${headers.join(',')}\n${rows.join('\n')}`);
  }

  return sections.join('\n\n');
}
