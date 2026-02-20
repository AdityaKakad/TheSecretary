import {
  docClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  BatchWriteCommand,
} from '../shared/db';
import { success, error } from '../shared/response';
import { getUserId } from '../shared/auth';

const CONVERSATIONS_TABLE = process.env.CONVERSATIONS_TABLE!;
const ACTION_ITEMS_TABLE = process.env.ACTION_ITEMS_TABLE!;
const PEOPLE_TABLE = process.env.PEOPLE_TABLE!;

const TABLE_MAP: Record<string, string> = {
  conversations: CONVERSATIONS_TABLE,
  actionItems: ACTION_ITEMS_TABLE,
  people: PEOPLE_TABLE,
};

export const handler = async (event: any) => {
  const userId = getUserId(event);
  if (!userId) return error('UNAUTHORIZED', 'Missing user identity', 401);

  const method = event.httpMethod;
  const resource = event.resource;

  try {
    if (method === 'POST' && resource === '/sync') {
      return await handleSync(userId, event);
    }
    if (method === 'DELETE' && resource === '/data/all') {
      return await handleDeleteAll(userId);
    }
    return error('NOT_FOUND', 'Route not found', 404);
  } catch (err: any) {
    console.log('sync-handler error', err);
    return error('INTERNAL', err.message || 'Internal server error', 500);
  }
};

async function handleSync(userId: string, event: any) {
  const body = JSON.parse(event.body || '{}');
  const { lastSyncAt, conversations = [], actionItems = [], people = [] } = body;

  const entityGroups: Record<string, any[]> = {
    conversations,
    actionItems,
    people,
  };

  for (const [entityType, entities] of Object.entries(entityGroups)) {
    const tableName = TABLE_MAP[entityType];
    for (const entity of entities) {
      await processEntity(userId, tableName, entity);
    }
  }

  const serverUpdates: Record<string, any[]> = {};
  for (const [entityType, tableName] of Object.entries(TABLE_MAP)) {
    serverUpdates[entityType] = await getUpdatedItems(userId, tableName, lastSyncAt);
  }

  return success({
    serverUpdates,
    conflicts: [],
    nextSyncToken: new Date().toISOString(),
    serverTime: new Date().toISOString(),
  });
}

async function processEntity(userId: string, tableName: string, entity: any) {
  const now = new Date().toISOString();

  if (entity.operation === 'create') {
    await docClient.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          ...entity.data,
          userId,
          createdAt: entity.data.createdAt || now,
          updatedAt: now,
        },
      })
    );
  } else if (entity.operation === 'update') {
    const { id, ...fields } = entity.data;
    const expressionParts: string[] = [];
    const names: Record<string, string> = {};
    const values: Record<string, any> = {};

    Object.entries(fields).forEach(([key, value], i) => {
      expressionParts.push(`#f${i} = :v${i}`);
      names[`#f${i}`] = key;
      values[`:v${i}`] = value;
    });

    expressionParts.push('#updatedAt = :updatedAt');
    names['#updatedAt'] = 'updatedAt';
    values[':updatedAt'] = now;

    await docClient.send(
      new UpdateCommand({
        TableName: tableName,
        Key: { userId, id },
        UpdateExpression: `SET ${expressionParts.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      })
    );
  } else if (entity.operation === 'delete') {
    await docClient.send(
      new DeleteCommand({
        TableName: tableName,
        Key: { userId, id: entity.data.id },
      })
    );
  }
}

async function getUpdatedItems(userId: string, tableName: string, lastSyncAt?: string): Promise<any[]> {
  const params: any = {
    TableName: tableName,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': userId } as Record<string, any>,
  };

  if (lastSyncAt) {
    params.FilterExpression = 'updatedAt > :lastSync';
    params.ExpressionAttributeValues[':lastSync'] = lastSyncAt;
  }

  const result = await docClient.send(new QueryCommand(params));
  return result.Items || [];
}

async function handleDeleteAll(userId: string) {
  for (const tableName of Object.values(TABLE_MAP)) {
    const items = await docClient.send(
      new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: { ':userId': userId },
        ProjectionExpression: 'userId, id',
      })
    );

    if (items.Items && items.Items.length > 0) {
      const batches = chunk(items.Items, 25);
      for (const batch of batches) {
        await docClient.send(
          new BatchWriteCommand({
            RequestItems: {
              [tableName]: batch.map((item) => ({
                DeleteRequest: { Key: { userId: item.userId, id: item.id } },
              })),
            },
          })
        );
      }
    }
  }

  return success({ deleted: true });
}

function chunk<T>(arr: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}
