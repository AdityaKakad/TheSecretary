import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { docClient, QueryCommand } from '../shared/db';

const CONVERSATIONS_TABLE = process.env.CONVERSATIONS_TABLE!;
const ACTION_ITEMS_TABLE = process.env.ACTION_ITEMS_TABLE!;
const PEOPLE_TABLE = process.env.PEOPLE_TABLE!;
const BEDROCK_EXTRACT_MODEL = process.env.BEDROCK_EXTRACT_MODEL!;

const bedrock = new BedrockRuntimeClient({});

export const handler = async (event: any) => {
  const { userId, date } = event;
  console.log('briefing-extract', { userId, date });

  if (!userId || !date) {
    throw new Error('Missing userId or date in input');
  }

  try {
    const [conversations, actionItems, people] = await Promise.all([
      queryItemsForDate(CONVERSATIONS_TABLE, userId, date),
      queryItemsForDate(ACTION_ITEMS_TABLE, userId, date),
      queryUserItems(PEOPLE_TABLE, userId),
    ]);

    console.log(
      `Fetched ${conversations.length} conversations, ${actionItems.length} action items, ${people.length} people`
    );

    if (conversations.length === 0) {
      return {
        userId,
        date,
        refinedActionItems: [],
        followUps: [],
        relationshipInsights: [],
        dayTopics: [],
        decisions: [],
        openLoops: [],
        skipped: true,
      };
    }

    const prompt = buildExtractionPrompt(conversations, actionItems, people);

    const response = await bedrock.send(
      new InvokeModelCommand({
        modelId: BEDROCK_EXTRACT_MODEL,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 4096,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
    );

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const content = responseBody.content[0].text;
    const extracted = parseJsonResponse(content);

    return {
      userId,
      date,
      ...extracted,
    };
  } catch (err: any) {
    console.log('briefing-extract error', err);
    throw err;
  }
};

function buildExtractionPrompt(
  conversations: any[],
  actionItems: any[],
  people: any[]
): string {
  return `You are analyzing a user's day of conversations. Analyze ALL conversations holistically and return valid JSON only.

Input:
- Conversations: ${JSON.stringify(conversations)}
- Existing action items: ${JSON.stringify(actionItems)}
- People identified: ${JSON.stringify(people)}

Return this exact JSON structure:
{
  "refinedActionItems": [{ "task": "", "owner": "user"|"other", "ownerName": "", "dueDate": "ISO or null", "priority": "high"|"medium"|"low", "confidence": 0.0-1.0 }],
  "followUps": [{ "description": "", "personName": "", "dueDate": "" }],
  "relationshipInsights": [{ "personName": "", "inferredRole": "", "interactionCount": 0, "pattern": "" }],
  "dayTopics": [""],
  "decisions": [""],
  "openLoops": [""]
}`;
}

function parseJsonResponse(text: string): any {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.log('Failed to parse JSON from response:', text);
    return {
      refinedActionItems: [],
      followUps: [],
      relationshipInsights: [],
      dayTopics: [],
      decisions: [],
      openLoops: [],
    };
  }

  try {
    return JSON.parse(jsonMatch[0]);
  } catch {
    console.log('Invalid JSON in response:', jsonMatch[0]);
    return {
      refinedActionItems: [],
      followUps: [],
      relationshipInsights: [],
      dayTopics: [],
      decisions: [],
      openLoops: [],
    };
  }
}

async function queryItemsForDate(
  tableName: string,
  userId: string,
  date: string
): Promise<any[]> {
  const startOfDay = `${date}T00:00:00.000Z`;
  const endOfDay = `${date}T23:59:59.999Z`;

  const result = await docClient.send(
    new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: 'userId = :userId',
      FilterExpression: 'createdAt BETWEEN :start AND :end',
      ExpressionAttributeValues: {
        ':userId': userId,
        ':start': startOfDay,
        ':end': endOfDay,
      },
    })
  );

  return result.Items || [];
}

async function queryUserItems(tableName: string, userId: string): Promise<any[]> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: { ':userId': userId },
    })
  );

  return result.Items || [];
}
