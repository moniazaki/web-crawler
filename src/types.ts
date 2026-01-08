

export interface CrawlTask {
  url: string;
  depth: number;
  referrer?: string;
  timestamp: number;
  retries: number;
}

export interface CrawledPage {
  url: string;
  normalizedUrl: string;
  content: string;
  contentType: string;
  statusCode: number;
  links: string[];
  depth: number;
  referrer?: string;
  timestamp: number;
  workerId: string;
  metadata: {
    title?: string;
    description?: string;
    keywords?: string[];
  };
}

export interface CrawlStats {
  urlsProcessed: number;
  urlsQueued: number;
  urlsFailed: number;
  urlsSkipped: number;
  startTime: number;
  errors: Map<string, number>;
}