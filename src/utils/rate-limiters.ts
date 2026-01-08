/**
 * Rate limiter for polite crawling >>> POLITENESS
 */
export class RateLimiter {
  private lastRequestTime: Map<string, number> = new Map();
  private minInterval: number;
  
  constructor(requestsPerSecond: number) {
    this.minInterval = 1000 / requestsPerSecond;
  }
  
  /**
   * Wait if necessary >>> rate limit 
   */
  async waitIfNeeded(domain: string): Promise<void> {
    const now = Date.now();
    const lastRequest = this.lastRequestTime.get(domain);
    
    if (lastRequest) {
      const timeSinceLastRequest = now - lastRequest;
      if (timeSinceLastRequest < this.minInterval) {
        const waitTime = this.minInterval - timeSinceLastRequest;
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    
    this.lastRequestTime.set(domain, Date.now());
  }
  
}