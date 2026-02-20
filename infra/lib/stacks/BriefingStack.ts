import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as sfn from 'aws-cdk-lib/aws-stepfunctions';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import { Construct } from 'constructs';
import { DatabaseStack } from './DatabaseStack';

export interface BriefingStackProps extends cdk.StackProps {
  tables: DatabaseStack;
}

export class BriefingStack extends cdk.Stack {
  public readonly triggerFn: lambda.Function;
  public readonly extractFn: lambda.Function;
  public readonly generateFn: lambda.Function;
  public readonly notifyFn: lambda.Function;
  public readonly stateMachine: sfn.StateMachine;

  constructor(scope: Construct, id: string, props: BriefingStackProps) {
    super(scope, id, props);

    const sharedEnv: Record<string, string> = {
      USERS_TABLE: props.tables.usersTable.tableName,
      CONVERSATIONS_TABLE: props.tables.conversationsTable.tableName,
      ACTION_ITEMS_TABLE: props.tables.actionItemsTable.tableName,
      PEOPLE_TABLE: props.tables.peopleTable.tableName,
      BRIEFINGS_TABLE: props.tables.briefingsTable.tableName,
      EXPORTS_TABLE: props.tables.exportsTable.tableName,
      BEDROCK_MODEL_ID: 'anthropic.claude-3-sonnet-20240229-v1:0',
      BEDROCK_EXTRACT_MODEL_ID: 'anthropic.claude-3-haiku-20240307-v1:0',
    };

    this.triggerFn = new lambda.Function(this, 'BriefingTrigger', {
      functionName: 'thesecretary-briefing-trigger',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/briefing-trigger'),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: sharedEnv,
    });

    this.extractFn = new lambda.Function(this, 'BriefingExtract', {
      functionName: 'thesecretary-briefing-extract',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/briefing-extract'),
      memorySize: 1024,
      timeout: cdk.Duration.seconds(60),
      environment: sharedEnv,
    });

    this.generateFn = new lambda.Function(this, 'BriefingGenerate', {
      functionName: 'thesecretary-briefing-generate',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/briefing-generate'),
      memorySize: 1024,
      timeout: cdk.Duration.seconds(60),
      environment: sharedEnv,
    });

    this.notifyFn = new lambda.Function(this, 'BriefingNotify', {
      functionName: 'thesecretary-briefing-notify',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/briefing-notify'),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      environment: sharedEnv,
    });

    const allTables = [
      props.tables.usersTable,
      props.tables.conversationsTable,
      props.tables.actionItemsTable,
      props.tables.peopleTable,
      props.tables.briefingsTable,
      props.tables.exportsTable,
    ];

    for (const fn of [this.triggerFn, this.extractFn, this.generateFn, this.notifyFn]) {
      for (const table of allTables) {
        table.grantReadWriteData(fn);
      }
    }

    const placeholder = new sfn.Pass(this, 'PlaceholderState', {
      result: sfn.Result.fromObject({ status: 'placeholder' }),
    });

    this.stateMachine = new sfn.StateMachine(this, 'BriefingStateMachine', {
      stateMachineName: 'thesecretary-briefing-pipeline',
      stateMachineType: sfn.StateMachineType.EXPRESS,
      definitionBody: sfn.DefinitionBody.fromChainable(placeholder),
      timeout: cdk.Duration.minutes(5),
    });

    new events.Rule(this, 'HourlyTriggerRule', {
      ruleName: 'thesecretary-hourly-briefing-trigger',
      schedule: events.Schedule.rate(cdk.Duration.hours(1)),
      targets: [new targets.LambdaFunction(this.triggerFn)],
    });

    const cleanupFn = new lambda.Function(this, 'CleanupPlaceholder', {
      functionName: 'thesecretary-cleanup',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/briefing-trigger'),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: sharedEnv,
    });

    for (const table of allTables) {
      table.grantReadWriteData(cleanupFn);
    }

    new events.Rule(this, 'DailyCleanupRule', {
      ruleName: 'thesecretary-daily-cleanup',
      schedule: events.Schedule.cron({ hour: '3', minute: '0' }),
      targets: [new targets.LambdaFunction(cleanupFn)],
    });
  }
}
