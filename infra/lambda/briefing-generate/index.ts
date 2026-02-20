import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { docClient, GetCommand, PutCommand } from '../shared/db';

const USERS_TABLE = process.env.USERS_TABLE!;
const BRIEFINGS_TABLE = process.env.BRIEFINGS_TABLE!;
const BEDROCK_GENERATE_MODEL = process.env.BEDROCK_GENERATE_MODEL!;

const bedrock = new BedrockRuntimeClient({});

export const handler = async (event: any) => {
  const {
    userId,
    date,
    refinedActionItems = [],
    followUps = [],
    relationshipInsights = [],
    dayTopics = [],
    decisions = [],
    openLoops = [],
    skipped,
  } = event;

  console.log('briefing-generate', { userId, date, skipped });

  if (!userId || !date) {
    throw new Error('Missing userId or date in input');
  }

  try {
    if (skipped) {
      const briefing = buildEmptyBriefing(userId, date);
      await saveBriefing(briefing);
      return briefing;
    }

    const userResult = await docClient.send(
      new GetCommand({ TableName: USERS_TABLE, Key: { userId } })
    );
    const preferences = userResult.Item?.preferences || {};

    const prompt = buildGenerationPrompt({
      refinedActionItems,
      followUps,
      relationshipInsights,
      dayTopics,
      decisions,
      openLoops,
      preferences,
    });

    const response = await bedrock.send(
      new InvokeModelCommand({
        modelId: BEDROCK_GENERATE_MODEL,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 2048,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
    );

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const content = responseBody.content[0].text;
    const generated = parseJsonResponse(content);

    const now = new Date().toISOString();
    const briefing = {
      userId,
      dateType: `${date}#evening`,
      date,
      type: 'evening',
      briefingId: `${userId}-${date}-evening`,
      headline: generated.headline || 'Your daily briefing',
      summary: generated.summary || '',
      morningPreview: generated.morningPreview || '',
      patterns: generated.patterns || [],
      refinedActionItems,
      followUps,
      relationshipInsights,
      dayTopics,
      decisions,
      openLoops,
      createdAt: now,
      updatedAt: now,
    };

    await saveBriefing(briefing);
    return briefing;
  } catch (err: any) {
    console.log('briefing-generate error', err);
    throw err;
  }
};

function buildEmptyBriefing(userId: string, date: string) {
  const now = new Date().toISOString();
  return {
    userId,
    dateType: `${date}#evening`,
    date,
    type: 'evening',
    briefingId: `${userId}-${date}-evening`,
    headline: 'No conversations today',
    summary: 'No conversations were recorded today.',
    morningPreview: '',
    patterns: [],
    refinedActionItems: [],
    followUps: [],
    relationshipInsights: [],
    dayTopics: [],
    decisions: [],
    openLoops: [],
    createdAt: now,
    updatedAt: now,
  };
}

function buildGenerationPrompt(data: any): string {
  return `Generate a concise daily briefing based on the analyzed conversation data. Return valid JSON only.

Analysis data:
- Action items: ${JSON.stringify(data.refinedActionItems)}
- Follow-ups needed: ${JSON.stringify(data.followUps)}
- Relationship insights: ${JSON.stringify(data.relationshipInsights)}
- Topics discussed: ${JSON.stringify(data.dayTopics)}
- Decisions made: ${JSON.stringify(data.decisions)}
- Open loops: ${JSON.stringify(data.openLoops)}
- User preferences: ${JSON.stringify(data.preferences)}

Return this exact JSON structure:
{
  "headline": "15 word max summary of the day",
  "summary": "2-3 sentence narrative of the day",
  "morningPreview": "what to focus on tomorrow",
  "patterns": ["pattern observations about communication or work habits"]
}`;
}

function parseJsonResponse(text: string): any {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.log('Failed to parse JSON from response:', text);
    return { headline: '', summary: '', morningPreview: '', patterns: [] };
  }

  try {
    return JSON.parse(jsonMatch[0]);
  } catch {
    console.log('Invalid JSON in response:', jsonMatch[0]);
    return { headline: '', summary: '', morningPreview: '', patterns: [] };
  }
}

async function saveBriefing(briefing: any) {
  await docClient.send(
    new PutCommand({ TableName: BRIEFINGS_TABLE, Item: briefing })
  );
}
