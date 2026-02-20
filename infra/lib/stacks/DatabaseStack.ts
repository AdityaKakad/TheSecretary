import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as kms from 'aws-cdk-lib/aws-kms';
import { Construct } from 'constructs';

export interface DatabaseStackProps extends cdk.StackProps {
  kmsKey: kms.IKey;
}

export class DatabaseStack extends cdk.Stack {
  public readonly usersTable: dynamodb.Table;
  public readonly conversationsTable: dynamodb.Table;
  public readonly actionItemsTable: dynamodb.Table;
  public readonly peopleTable: dynamodb.Table;
  public readonly briefingsTable: dynamodb.Table;
  public readonly exportsTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id, props);

    const tableDefaults: Partial<dynamodb.TableProps> = {
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.CUSTOMER_MANAGED,
      encryptionKey: props.kmsKey,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    };

    this.usersTable = new dynamodb.Table(this, 'UsersTable', {
      ...tableDefaults,
      tableName: 'thesecretary-users',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
    } as dynamodb.TableProps);

    this.conversationsTable = new dynamodb.Table(this, 'ConversationsTable', {
      ...tableDefaults,
      tableName: 'thesecretary-conversations',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'conversationId', type: dynamodb.AttributeType.STRING },
    } as dynamodb.TableProps);
    this.conversationsTable.addGlobalSecondaryIndex({
      indexName: 'DateIndex',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
    });

    this.actionItemsTable = new dynamodb.Table(this, 'ActionItemsTable', {
      ...tableDefaults,
      tableName: 'thesecretary-action-items',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'actionItemId', type: dynamodb.AttributeType.STRING },
    } as dynamodb.TableProps);
    this.actionItemsTable.addGlobalSecondaryIndex({
      indexName: 'DueDateIndex',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'dueDate', type: dynamodb.AttributeType.STRING },
    });
    this.actionItemsTable.addGlobalSecondaryIndex({
      indexName: 'StatusIndex',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'status', type: dynamodb.AttributeType.STRING },
    });

    this.peopleTable = new dynamodb.Table(this, 'PeopleTable', {
      ...tableDefaults,
      tableName: 'thesecretary-people',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'personId', type: dynamodb.AttributeType.STRING },
    } as dynamodb.TableProps);
    this.peopleTable.addGlobalSecondaryIndex({
      indexName: 'LastSeenIndex',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'lastSeenAt', type: dynamodb.AttributeType.STRING },
    });

    this.briefingsTable = new dynamodb.Table(this, 'BriefingsTable', {
      ...tableDefaults,
      tableName: 'thesecretary-briefings',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'dateType', type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: 'ttl',
    } as dynamodb.TableProps);

    this.exportsTable = new dynamodb.Table(this, 'ExportsTable', {
      ...tableDefaults,
      tableName: 'thesecretary-exports',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'exportId', type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: 'ttl',
    } as dynamodb.TableProps);
  }
}
