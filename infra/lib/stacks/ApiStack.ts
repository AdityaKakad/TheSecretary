import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import { DatabaseStack } from './DatabaseStack';

export interface ApiStackProps extends cdk.StackProps {
  tables: DatabaseStack;
  exportsBucket: s3.IBucket;
}

export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly syncHandler: lambda.Function;
  public readonly userHandler: lambda.Function;
  public readonly exportHandler: lambda.Function;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const sharedEnv: Record<string, string> = {
      USERS_TABLE: props.tables.usersTable.tableName,
      CONVERSATIONS_TABLE: props.tables.conversationsTable.tableName,
      ACTION_ITEMS_TABLE: props.tables.actionItemsTable.tableName,
      PEOPLE_TABLE: props.tables.peopleTable.tableName,
      BRIEFINGS_TABLE: props.tables.briefingsTable.tableName,
      EXPORTS_TABLE: props.tables.exportsTable.tableName,
      EXPORTS_BUCKET: props.exportsBucket.bucketName,
      REGION: 'us-east-1',
    };

    this.syncHandler = new lambda.Function(this, 'SyncHandler', {
      functionName: 'thesecretary-sync-handler',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/sync-handler'),
      memorySize: 512,
      timeout: cdk.Duration.seconds(30),
      environment: sharedEnv,
    });

    this.userHandler = new lambda.Function(this, 'UserHandler', {
      functionName: 'thesecretary-user-handler',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/user-handler'),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      environment: sharedEnv,
    });

    this.exportHandler = new lambda.Function(this, 'ExportHandler', {
      functionName: 'thesecretary-export-handler',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/export-handler'),
      memorySize: 512,
      timeout: cdk.Duration.seconds(300),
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

    for (const table of allTables) {
      table.grantReadWriteData(this.syncHandler);
      table.grantReadWriteData(this.userHandler);
      table.grantReadWriteData(this.exportHandler);
    }

    props.exportsBucket.grantReadWrite(this.exportHandler);

    this.api = new apigateway.RestApi(this, 'Api', {
      restApiName: 'thesecretary-api',
      deployOptions: { stageName: 'v1' },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'Authorization',
          'X-Amz-Date',
          'X-Api-Key',
          'X-Amz-Security-Token',
        ],
      },
    });

    const syncIntegration = new apigateway.LambdaIntegration(this.syncHandler);
    const userIntegration = new apigateway.LambdaIntegration(this.userHandler);
    const exportIntegration = new apigateway.LambdaIntegration(this.exportHandler);

    const sync = this.api.root.addResource('sync');
    sync.addMethod('POST', syncIntegration);

    const user = this.api.root.addResource('user');
    const profile = user.addResource('profile');
    profile.addMethod('GET', userIntegration);
    const preferences = user.addResource('preferences');
    preferences.addMethod('PATCH', userIntegration);

    const briefing = this.api.root.addResource('briefing');
    const today = briefing.addResource('today');
    today.addMethod('GET', userIntegration);
    const briefingDate = briefing.addResource('{date}');
    briefingDate.addMethod('GET', userIntegration);
    const generateBriefing = briefing.addResource('generate');
    generateBriefing.addMethod('POST', userIntegration);

    const exportResource = this.api.root.addResource('export');
    const exportRequest = exportResource.addResource('request');
    exportRequest.addMethod('POST', exportIntegration);
    const exportById = exportResource.addResource('{exportId}');
    exportById.addMethod('GET', exportIntegration);

    const data = this.api.root.addResource('data');
    const dataAll = data.addResource('all');
    dataAll.addMethod('DELETE', syncIntegration);
  }
}
