import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import {
  docClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  QueryCommand,
} from '../shared/db';
import { success, error } from '../shared/response';
import { getUserId } from '../shared/auth';

const USERS_TABLE = process.env.USERS_TABLE!;
const BRIEFINGS_TABLE = process.env.BRIEFINGS_TABLE!;
const BRIEFING_STATE_MACHINE_ARN = process.env.BRIEFING_STATE_MACHINE_ARN!;

const sfnClient = new SFNClient({});

export const handler = async (event: any) => {
  const userId = getUserId(event);
  if (!userId) return error('UNAUTHORIZED', 'Missing user identity', 401);

  const method = event.httpMethod;
  const resource = event.resource;

  try {
    if (method === 'GET' && resource === '/user/profile') {
      return await getProfile(userId);
    }
    if (method === 'PATCH' && resource === '/user/preferences') {
      return await updatePreferences(userId, event);
    }
    if (method === 'POST' && resource === '/user/device-token') {
      return await addDeviceToken(userId, event);
    }
    if (method === 'GET' && resource === '/briefing/today') {
      return await getBriefingByDate(userId, todayDate());
    }
    if (method === 'GET' && resource === '/briefing/{date}') {
      const date = event.pathParameters?.date;
      if (!date) return error('BAD_REQUEST', 'Missing date parameter');
      return await getBriefingByDate(userId, date);
    }
    if (method === 'POST' && resource === '/briefing/generate') {
      return await generateBriefing(userId);
    }
    if (method === 'GET' && resource === '/briefing/history') {
      return await getBriefingHistory(userId, event);
    }
    return error('NOT_FOUND', 'Route not found', 404);
  } catch (err: any) {
    console.log('user-handler error', err);
    return error('INTERNAL', err.message || 'Internal server error', 500);
  }
};

async function getProfile(userId: string) {
  const result = await docClient.send(
    new GetCommand({ TableName: USERS_TABLE, Key: { userId } })
  );

  if (result.Item) {
    return success({ profile: result.Item });
  }

  const now = new Date().toISOString();
  const defaultUser = {
    userId,
    createdAt: now,
    updatedAt: now,
    preferences: {
      eveningBriefingHour: 21,
      morningBriefingHour: 7,
      timezone: 'UTC',
      briefingEnabled: true,
    },
    deviceTokens: [],
  };

  await docClient.send(
    new PutCommand({ TableName: USERS_TABLE, Item: defaultUser })
  );

  return success({ profile: defaultUser });
}

async function updatePreferences(userId: string, event: any) {
  const body = JSON.parse(event.body || '{}');
  const { preferences } = body;
  if (!preferences) return error('BAD_REQUEST', 'Missing preferences');

  const expressionParts: string[] = [];
  const names: Record<string, string> = {};
  const values: Record<string, any> = {};

  Object.entries(preferences).forEach(([key, value], i) => {
    expressionParts.push(`preferences.#pk${i} = :pv${i}`);
    names[`#pk${i}`] = key;
    values[`:pv${i}`] = value;
  });

  expressionParts.push('updatedAt = :now');
  values[':now'] = new Date().toISOString();

  const result = await docClient.send(
    new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: 'ALL_NEW',
    })
  );

  return success({ preferences: result.Attributes?.preferences });
}

async function addDeviceToken(userId: string, event: any) {
  const body = JSON.parse(event.body || '{}');
  const { token } = body;
  if (!token) return error('BAD_REQUEST', 'Missing token');

  await docClient.send(
    new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression:
        'SET deviceTokens = list_append(if_not_exists(deviceTokens, :empty), :token), updatedAt = :now',
      ExpressionAttributeValues: {
        ':token': [token],
        ':empty': [],
        ':now': new Date().toISOString(),
      },
    })
  );

  return success({ added: true });
}

async function getBriefingByDate(userId: string, date: string) {
  const result = await docClient.send(
    new QueryCommand({
      TableName: BRIEFINGS_TABLE,
      KeyConditionExpression: 'userId = :userId AND begins_with(#sk, :date)',
      ExpressionAttributeNames: { '#sk': 'dateType' },
      ExpressionAttributeValues: {
        ':userId': userId,
        ':date': date,
      },
    })
  );

  const briefings = result.Items || [];
  const evening = briefings.find((b: any) => b.type === 'evening') || null;
  const morning = briefings.find((b: any) => b.type === 'morning') || null;

  return success({ evening, morning });
}

async function generateBriefing(userId: string) {
  const date = todayDate();

  const execution = await sfnClient.send(
    new StartExecutionCommand({
      stateMachineArn: BRIEFING_STATE_MACHINE_ARN,
      name: `briefing-${userId}-${date}-${Date.now()}`,
      input: JSON.stringify({ userId, date, type: 'evening' }),
    })
  );

  return success({ executionId: execution.executionArn });
}

async function getBriefingHistory(userId: string, event: any) {
  const queryParams = event.queryStringParameters || {};
  const limit = parseInt(queryParams.limit || '20', 10);

  const params: any = {
    TableName: BRIEFINGS_TABLE,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': userId },
    ScanIndexForward: false,
    Limit: limit,
  };

  if (queryParams.nextToken) {
    params.ExclusiveStartKey = JSON.parse(
      Buffer.from(queryParams.nextToken, 'base64').toString()
    );
  }

  const result = await docClient.send(new QueryCommand(params));

  const nextToken = result.LastEvaluatedKey
    ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64')
    : null;

  return success({ briefings: result.Items || [], nextToken });
}

function todayDate(): string {
  return new Date().toISOString().split('T')[0];
}
