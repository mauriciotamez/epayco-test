import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { MongoClient, Db } from 'mongodb';
import { INestApplication } from '@nestjs/common';

export class TestDatabaseHelper {
  private static mongoReplSet: MongoMemoryReplSet;
  private static mongoClient: MongoClient;
  private static mongoDb: Db;

  static async startTestDatabase(): Promise<string> {
    try {
      // Create an in-memory MongoDB replica set to support transactions
      this.mongoReplSet = await MongoMemoryReplSet.create({
        replSet: {
          count: 1, // Single node replica set (sufficient for testing)
          name: 'epayco-test-rs',
          storageEngine: 'wiredTiger',
        },
        binary: {
          version: '6.0.0', // Use a specific MongoDB version
        },
        instanceOpts: [
          {
            port: undefined,
          },
        ],
      });

      const uri = this.mongoReplSet.getUri();
      console.log(`Test MongoDB Replica Set started at: ${uri}`);

      // Connect to the test database with replica set options
      this.mongoClient = new MongoClient(uri, {
        readPreference: 'primary',
        readConcern: { level: 'majority' },
        writeConcern: { w: 'majority', j: true },
      });

      await this.mongoClient.connect();
      this.mongoDb = this.mongoClient.db('epayco_wallet_test');

      // Verify replica set status
      const admin = this.mongoDb.admin();
      const replSetStatus = await admin.replSetGetStatus();
      console.log(
        `Replica set status: ${replSetStatus.set} (${replSetStatus.members.length} members)`
      );

      return uri;
    } catch (error) {
      console.error('Failed to start test database:', error);
      throw error;
    }
  }

  static async stopTestDatabase(): Promise<void> {
    try {
      if (this.mongoClient) {
        await this.mongoClient.close();
      }
      if (this.mongoReplSet) {
        await this.mongoReplSet.stop();
      }
      console.log('Test MongoDB Replica Set stopped');
    } catch (error) {
      console.error('Failed to stop test database:', error);
    }
  }

  static async clearDatabase(): Promise<void> {
    try {
      if (this.mongoDb) {
        const collections = await this.mongoDb.listCollections().toArray();
        for (const collection of collections) {
          await this.mongoDb.collection(collection.name).deleteMany({});
        }
        console.log('Test database cleared');
      }
    } catch (error) {
      console.error('Failed to clear test database:', error);
    }
  }

  static getDatabase(): Db {
    return this.mongoDb;
  }

  static getConnection(): MongoClient {
    return this.mongoClient;
  }

  static async cleanupAfterTest(_app: INestApplication): Promise<void> {
    try {
      // Clear all collections after each test
      await this.clearDatabase();
    } catch (error) {
      console.warn('Test cleanup failed:', error.message);
    }
  }
}
