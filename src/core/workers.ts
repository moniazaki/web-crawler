import { CrawlerConfig } from '../../config/default';
import { CrawlTask, CrawlStats, CrawledPage } from '../types';
import { URLQueue } from '../storage/queue';
import { VisitedTracker } from '../storage/visited';
import { CrawlStorage } from '../storage/database';
import { URLFetcher } from './fetchers';
import { HTMLParser } from './parser';
import { URLFilter } from '../utils/url-filters';
import { URLNormalizer } from '../utils/normalizers';

/**
 * Main Worker
 * Processes URLs from queue, crawls pages, and stores results
 */
export class CrawlerWorker {
  private config: CrawlerConfig;
  private queue: URLQueue;
  private storage: CrawlStorage;
  private visitedTracker: VisitedTracker;
  private fetcher: URLFetcher;
  private filter: URLFilter;
  private stats: CrawlStats;
  private isRunning: boolean = false;
  
  constructor(config: CrawlerConfig) {
    this.config = config;
    this.queue = new URLQueue(config);
    this.storage = new CrawlStorage(config);
    this.visitedTracker = new VisitedTracker(config);
    this.fetcher = new URLFetcher(config);
    this.filter = new URLFilter(config);
    this.stats = {
      urlsProcessed: 0,
      urlsQueued: 0,
      urlsFailed: 0,
      urlsSkipped: 0,
      startTime: Date.now(),
      errors: new Map()
    };
  }
  
  /**
   * Initialize worker 
   */
  async initialize(): Promise<void> {
    console.log(`[${this.config.worker.nodeId}] Initializing worker...`);
    
    await this.visitedTracker.connect();
    await this.queue.connect();
    await this.storage.connect();
    
    console.log(`[${this.config.worker.nodeId}] Worker initialized successfully`);
  }
  
  /**
   * Shutdown worker
   */
  async shutdown(): Promise<void> {
    console.log(`[${this.config.worker.nodeId}] Shutting down worker...`);
    this.isRunning = false;
    
    await this.queue.disconnect();
    await this.storage.disconnect();
    await this.visitedTracker.disconnect();
    
    this.logStats();
    console.log(`[${this.config.worker.nodeId}] Worker shutdown complete`);
  }
  
  /**
   * Start crawling >>> seed the queue and start consuming from queue
   */
  async start(): Promise<void> {
    console.log(`[${this.config.worker.nodeId}] Starting crawler...`);
    this.isRunning = true;
    
    
    const seedTask: CrawlTask = {
      url: this.config.crawler.seedUrl,
      depth: 0,
      timestamp: Date.now(),
      retries: 0
    };
    
    await this.queue.push(seedTask);
    console.log(`[${this.config.worker.nodeId}] Seeded with: ${seedTask.url}`);
    
    
    const statsInterval = setInterval(() => {
      if (this.isRunning) {
        this.logStats();
      } else {
        clearInterval(statsInterval);
      }
    }, 30000); 
    
    
    await this.queue.consume(async (task) => {
      if (!this.isRunning) return;
      await this.processTask(task);
    });
  }
  
  /**
   * Process a  crawl task
   */
  private async processTask(task: CrawlTask): Promise<void> {
    const startTime = Date.now();
    
    try {
      console.log(`[${this.config.worker.nodeId}] Processing: ${task.url} (depth: ${task.depth})`);
      
  
      const normalizedUrl = URLNormalizer.normalize(task.url);
      

      const isNew = await this.visitedTracker.markVisited(normalizedUrl);
      if (!isNew) {
        console.log(`[${this.config.worker.nodeId}] Skipped (already visited): ${normalizedUrl}`);
        this.stats.urlsSkipped++;
        return;
      }
      
      const { content, contentType, statusCode } = await this.fetcher.fetch(task.url);
      

      if (!contentType.includes('text/html')) {
        console.log(`[${this.config.worker.nodeId}] Skipped (not HTML): ${task.url}`);
        this.stats.urlsSkipped++;
        return;
      }
      
      const links = HTMLParser.extractLinks(content, task.url);
      console.log(`[${this.config.worker.nodeId}] Found ${links.length} links`);
      
      const metadata = HTMLParser.extractMetadata(content);
      

      const page: CrawledPage = {
        url: task.url,
        normalizedUrl,
        content,
        contentType,
        statusCode,
        links,
        depth: task.depth,
        referrer: task.referrer,
        timestamp: Date.now(),
        workerId: this.config.worker.nodeId,
        metadata
      };
      
      await this.storage.store(page);
      this.stats.urlsProcessed++;
      
      const newTasks: CrawlTask[] = [];
      for (const link of links) {
        try {
          const normalizedLink = URLNormalizer.normalize(link);
          
          if (this.filter.shouldCrawl(normalizedLink, task.depth + 1)) {
            newTasks.push({
              url: normalizedLink,
              depth: task.depth + 1,
              referrer: task.url,
              timestamp: Date.now(),
              retries: 0
            });
          }
        } catch (error) {
        }
      }
      
      if (newTasks.length > 0) {
        await this.queue.pushBatch(newTasks);
        this.stats.urlsQueued += newTasks.length;
        console.log(`[${this.config.worker.nodeId}] Queued ${newTasks.length} new URLs`);
      }
      
      const duration = Date.now() - startTime;
      console.log(`[${this.config.worker.nodeId}] Completed in ${duration}ms: ${task.url}`);
      
    } catch (error: any) {
      this.stats.urlsFailed++;
      const errorType = error.constructor.name;
      this.stats.errors.set(errorType, (this.stats.errors.get(errorType) || 0) + 1);
      
      console.error(`[${this.config.worker.nodeId}] Error processing ${task.url}:`, error.message);
      
      if (task.retries < this.config.crawler.maxRetries) {
        task.retries++;
        await this.queue.push(task);
        console.log(`[${this.config.worker.nodeId}] Retry ${task.retries}/${this.config.crawler.maxRetries}: ${task.url}`);
      } else {
        await this.queue.pushToDeadLetter(task, error.message);
        console.log(`[${this.config.worker.nodeId}] Moved to dead letter queue: ${task.url}`);
      }
    }
  }
  
  /**
   * Log statistics >>> IMP
   */
  private logStats(): void {
    const runtime = (Date.now() - this.stats.startTime) / 1000;
    const throughput = this.stats.urlsProcessed / runtime;
    
    console.log('\n=== CRAWLER STATISTICS ===');
    console.log(`Worker ID: ${this.config.worker.nodeId}`);
    console.log(`Runtime: ${runtime.toFixed(2)}s`);
    console.log(`URLs Processed: ${this.stats.urlsProcessed}`);
    console.log(`URLs Queued: ${this.stats.urlsQueued}`);
    console.log(`URLs Failed: ${this.stats.urlsFailed}`);
    console.log(`URLs Skipped: ${this.stats.urlsSkipped}`);
    console.log(`Throughput: ${throughput.toFixed(2)} URLs/s`);
    
    if (this.stats.errors.size > 0) {
      console.log('\nErrors by type:');
      this.stats.errors.forEach((count, type) => {
        console.log(`  ${type}: ${count}`);
      });
    }
    console.log('========================\n');
  }
  
  /**
   * Get current statistics
   */
  getStats(): CrawlStats {
    return { ...this.stats };
  }
}