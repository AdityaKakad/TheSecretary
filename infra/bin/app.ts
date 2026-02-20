#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { SecurityStack } from '../lib/stacks/SecurityStack';
import { AuthStack } from '../lib/stacks/AuthStack';
import { DatabaseStack } from '../lib/stacks/DatabaseStack';
import { StorageStack } from '../lib/stacks/StorageStack';
import { BriefingStack } from '../lib/stacks/BriefingStack';
import { ApiStack } from '../lib/stacks/ApiStack';

const app = new cdk.App();

const env: cdk.Environment = {
  region: 'us-east-1',
  account: process.env.CDK_DEFAULT_ACCOUNT,
};

const securityStack = new SecurityStack(app, 'TheSecretary-Security', { env });

const authStack = new AuthStack(app, 'TheSecretary-Auth', { env });
authStack.addDependency(securityStack);

const databaseStack = new DatabaseStack(app, 'TheSecretary-Database', {
  env,
  kmsKey: securityStack.kmsKey,
});
databaseStack.addDependency(securityStack);

const storageStack = new StorageStack(app, 'TheSecretary-Storage', {
  env,
  kmsKey: securityStack.kmsKey,
});
storageStack.addDependency(securityStack);

const briefingStack = new BriefingStack(app, 'TheSecretary-Briefing', {
  env,
  tables: databaseStack,
});
briefingStack.addDependency(databaseStack);

const apiStack = new ApiStack(app, 'TheSecretary-Api', {
  env,
  tables: databaseStack,
  exportsBucket: storageStack.exportsBucket,
});
apiStack.addDependency(securityStack);
apiStack.addDependency(authStack);
apiStack.addDependency(databaseStack);
apiStack.addDependency(storageStack);
apiStack.addDependency(briefingStack);

app.synth();
