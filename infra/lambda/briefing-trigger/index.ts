import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { docClient, ScanCommand } from '../shared/db';

const USERS_TABLE = process.env.USERS_TABLE!;
const BRIEFING_STATE_MACHINE_ARN = process.env.BRIEFING_STATE_MACHINE_ARN!;

const sfnClient = new SFNClient({});

export const handler = async (event: any) => {
  console.log('briefing-trigger invoked', JSON.stringify(event));

  const currentHourUTC = new Date().getUTCHours();
  const today = new Date().toISOString().split('T')[0];

  try {
    const users = await getAllMatchingUsers(currentHourUTC);
    console.log(`Found ${users.length} users for hour ${currentHourUTC}`);

    let triggered = 0;

    for (const user of users) {
      try {
        await sfnClient.send(
          new StartExecutionCommand({
            stateMachineArn: BRIEFING_STATE_MACHINE_ARN,
            name: `briefing-${user.userId}-${today}-${Date.now()}`,
            input: JSON.stringify({
              userId: user.userId,
              date: today,
              type: 'evening',
            }),
          })
        );
        triggered++;
      } catch (err: any) {
        console.log(`Failed to trigger briefing for ${user.userId}`, err.message);
      }
    }

    console.log(`Triggered ${triggered} briefings`);
    return { triggered };
  } catch (err: any) {
    console.log('briefing-trigger error', err);
    throw err;
  }
};

async function getAllMatchingUsers(hourUTC: number): Promise<any[]> {
  const matched: any[] = [];
  let lastKey: any = undefined;

  do {
    const result = await docClient.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression:
          'preferences.eveningBriefingHour = :hour AND preferences.briefingEnabled = :enabled',
        ExpressionAttributeValues: {
          ':hour': hourUTC,
          ':enabled': true,
        },
        ExclusiveStartKey: lastKey,
      })
    );
    matched.push(...(result.Items || []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);

  return matched;
}
