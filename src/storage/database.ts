import { MongoClient, Db, Collection } from 'mongodb';
import { CrawlerConfig } from '../../config/default';
import { CrawledPage } from '../types';

/**
 * MongoDB Storage >>> crawled pages >>> content
 */
export class CrawlStorage {
  private client: MongoClient;
  private db: Db | null = null;
  private collection: Collection<CrawledPage> | null = null;
  private config: CrawlerConfig;
  
  constructor(config: CrawlerConfig) {
    this.config = config;
    this.client = new MongoClient(config.mongodb.uri);
  }
  
  /**
   * Connect to MongoDB
   */
  async connect(): Promise<void> {
    await this.client.connect();
    this.db = this.client.db(this.config.mongodb.database);
    this.collection = this.db.collection<CrawledPage>(this.config.mongodb.collection);
    await this.collection.createIndex({ normalizedUrl: 1 }, { unique: true });
    await this.collection.createIndex({ timestamp: -1 });
    await this.collection.createIndex({ depth: 1 });
    await this.collection.createIndex({ workerId: 1 });
    
    console.log('Connected to MongoDB');
  }
  
  /**
   * Disconnect from MongoDB
   */
  async disconnect(): Promise<void> {
    await this.client.close();
    console.log('Disconnected from MongoDB');
  }
  
  /**
   * Store crawled page
   */
  async store(page: CrawledPage): Promise<void> {
    if (!this.collection) {
      throw new Error('Not connected to MongoDB');
    }
    
    await this.collection.updateOne(
      { normalizedUrl: page.normalizedUrl },
      { $set: page },
      { upsert: true }
    );
  }
  
  /**
   * Get statistics
   */
  async getStats(): Promise<{
    total: number;
    byDepth: Array<{ depth: number; count: number }>;
  }> {
    if (!this.collection) {
      throw new Error('Not connected to MongoDB');
    }
    
    const total = await this.collection.countDocuments();
    const byDepth = await this.collection.aggregate([
      { $group: { _id: '$depth', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { depth: '$_id', count: 1, _id: 0 } }
    ]).toArray();
    
    return { 
      total, 
      byDepth: byDepth as Array<{ depth: number; count: number }> 
    };
  }
  
  /**
   * Get a page by URL
   */
  async getPage(normalizedUrl: string): Promise<CrawledPage | null> {
    if (!this.collection) {
      throw new Error('Not connected to MongoDB');
    }
    
    return await this.collection.findOne({ normalizedUrl });
  }
}