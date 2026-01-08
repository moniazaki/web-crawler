import { createClient, RedisClientType } from 'redis';
import { CrawlerConfig } from '../../config/default';
import { URLNormalizer } from '../utils/normalizers';

/**
 * Visited URL Tracker using Redis
 * IMP >>> deduplication
 */
export class VisitedTracker {
  private client: RedisClientType;
  private config: CrawlerConfig;
  
  constructor(config: CrawlerConfig) {
    this.config = config;
    this.client = createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port
      }
    });
    
    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });
  }
  
  /**
   * Connect to Redis
   */
  async connect(): Promise<void> {
    await this.client.connect();
  }
  
  /**
   * Disconnect from Redis
   */
  async disconnect(): Promise<void> {
    await this.client.disconnect();
  }
  
  /**
   * Mark URL as visited 
   * Returns true if URL was newly marked, false if already visited
   */
  async markVisited(url: string): Promise<boolean> {
    const key = this.getKey(url);
    const result = await this.client.set(key, '1', {
      NX: true, // IMP >>> atomic operation
      EX: this.config.redis.ttl
    });
    return result !== null;
  }
  
  /**
   * Check if URL was already visited
   */
  async isVisited(url: string): Promise<boolean> {
    const key = this.getKey(url);
    const result = await this.client.exists(key);
    return result === 1;
  }
  
  /**
   * Get statistics
   */
  async getStats(): Promise<{ total: number }> {
    const pattern = `${this.config.redis.visitedKeyPrefix}*`;
    const keys = await this.client.keys(pattern);
    return { total: keys.length };
  }
  
  /**
   * Generate Redis key for URL
   */
  private getKey(url: string): string {
    const hash = URLNormalizer.hash(url);
    return `${this.config.redis.visitedKeyPrefix}${hash}`;
  }
}