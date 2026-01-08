import axios, { AxiosInstance } from 'axios';
import { CrawlerConfig } from '../../config/default';
import { RateLimiter } from '../utils/rate-limiters';
import { URLNormalizer } from '../utils/normalizers';

/**
 * HTTP Fetcher +  retry logic +  rate limiting
 */
export class URLFetcher {
  private client: AxiosInstance;
  private config: CrawlerConfig;
  private rateLimiter: RateLimiter;
  
  constructor(config: CrawlerConfig) {
    this.config = config;
    this.client = axios.create({
      timeout: config.crawler.requestTimeout,
      headers: {
        'User-Agent': config.crawler.userAgent
      },
      maxRedirects: 5,
      validateStatus: (status) => status < 500 
    });
    this.rateLimiter = new RateLimiter(config.crawler.domainRateLimit);
  }
  
  /**
   * Fetch URL + retries + rate limiting
   */
  async fetch(url: string): Promise<{
    content: string;
    contentType: string;
    statusCode: number;
  }> {
    const domain = URLNormalizer.getDomain(url);
    
    
    await this.rateLimiter.waitIfNeeded(domain);

    let lastError: Error | null = null;
    for (let attempt = 0; attempt < this.config.crawler.maxRetries; attempt++) {
      try {
        const response = await this.client.get(url);
        
        return {
          content: response.data,
          contentType: response.headers['content-type'] || 'text/html',
          statusCode: response.status
        };
      } catch (error: any) {
        lastError = error;
        
      
        if (error.response && error.response.status < 500) {
          throw error;
        }
        
        if (attempt < this.config.crawler.maxRetries - 1) {
          await new Promise(resolve => 
            setTimeout(resolve, this.config.crawler.retryDelay * Math.pow(2, attempt))
          );
        }
      }
    }
    
    throw lastError || new Error('Failed to fetch URL');
  }
}