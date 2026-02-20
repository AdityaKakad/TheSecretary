import * as cdk from 'aws-cdk-lib';
import * as kms from 'aws-cdk-lib/aws-kms';
import { Construct } from 'constructs';

export class SecurityStack extends cdk.Stack {
  public readonly kmsKey: kms.Key;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    this.kmsKey = new kms.Key(this, 'MasterKey', {
      alias: 'thesecretary-master',
      enableKeyRotation: true,
      description: 'Master encryption key for TheSecretary',
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
  }
}
