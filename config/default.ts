export interface CrawlerConfig {
  kafka: {
    brokers: string[];
    clientId: string;
    groupId: string;
    topic: string;
    deadLetterTopic: string;
  };
  
  redis: {
    host: string;
    port: number;
    db: number;
    visitedKeyPrefix: string;
    ttl: number;
  };
  
  mongodb: {
    uri: string;
    database: string;
    collection: string;
  };
  
  crawler: {
    seedUrl: string;
    maxDepth: number;
    requestTimeout: number;
    maxRetries: number;
    retryDelay: number;
    maxConcurrentRequests: number;
    userAgent: string;
    respectRobotsTxt: boolean;
    sameDomainOnly: boolean;
    domainRateLimit: number;
  };
  
  worker: {
    nodeId: string;
    maxPollInterval: number;
  };
}

export const defaultConfig: CrawlerConfig = {
  kafka: {
    brokers: process.env.KAFKA_BROKERS?.split(',') || ['localhost:9092'],
    clientId: 'web-crawler',
    groupId: 'crawler-workers',
    topic: 'urls-to-crawl',
    deadLetterTopic: 'failed-urls'
  },
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    db: 0,
    visitedKeyPrefix: 'visited:',
    ttl: 86400 * 7 // 7 days
  },
  
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
    database: 'web_crawler',
    collection: 'pages'
  },
  
  crawler: {
    seedUrl: process.env.SEED_URL || 'https://ipfabric.io/',
    maxDepth: parseInt(process.env.MAX_DEPTH || '3'),
    requestTimeout: 30000,
    maxRetries: 3,
    retryDelay: 1000,
    maxConcurrentRequests: 10,
    userAgent: 'DistributedWebCrawler/1.0',
    respectRobotsTxt: true,
    sameDomainOnly: true,
    domainRateLimit: 1
  },
  
  worker: {
    nodeId: process.env.WORKER_ID || `worker-${Math.random().toString(36).substr(2, 9)}`,
    maxPollInterval: 30000
  }
};