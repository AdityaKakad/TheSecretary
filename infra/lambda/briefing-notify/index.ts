import { docClient, GetCommand } from '../shared/db';

const USERS_TABLE = process.env.USERS_TABLE!;

export const handler = async (event: any) => {
  const { userId, briefingId } = event;
  console.log('briefing-notify', { userId, briefingId });

  if (!userId) {
    throw new Error('Missing userId in input');
  }

  try {
    const userResult = await docClient.send(
      new GetCommand({ TableName: USERS_TABLE, Key: { userId } })
    );

    const deviceTokens: string[] = userResult.Item?.deviceTokens || [];
    console.log(`User ${userId} has ${deviceTokens.length} device tokens`);

    for (const token of deviceTokens) {
      console.log(`[STUB] Would send push notification to token: ${token.substring(0, 8)}...`);
    }

    console.log(`Notification process complete for briefing ${briefingId}`);

    return {
      userId,
      briefingId,
      notified: true,
      tokenCount: deviceTokens.length,
    };
  } catch (err: any) {
    console.log('briefing-notify error', err);
    throw err;
  }
};
