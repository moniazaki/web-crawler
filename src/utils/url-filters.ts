import { CrawlerConfig } from '../../config/default';
import { URLNormalizer } from './normalizers';

/**
 * Filters URLs 
 */
export class URLFilter {
  private config: CrawlerConfig;
  private seedDomain: string;
  
  // Common file extensions to skip
  private readonly SKIP_EXTENSIONS = new Set([
    'pdf', 'zip', 'tar', 'gz', 'rar', '7z',
    'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp',
    'mp3', 'mp4', 'avi', 'mov', 'wmv', 'flv',
    'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'exe', 'dmg', 'pkg', 'deb', 'rpm'
  ]);
  
  constructor(config: CrawlerConfig) {
    this.config = config;
    this.seedDomain = URLNormalizer.getDomain(config.crawler.seedUrl);
  }
  
  /**
   * Check if URL should be crawled
   */
  shouldCrawl(url: string, depth: number): boolean {
    if (depth > this.config.crawler.maxDepth) {
      return false;
    }
    
    // Check if valid HTTP URL
    if (!URLNormalizer.isValidHttpUrl(url)) {
      return false;
    }
    
    // Check same domain 
    if (this.config.crawler.sameDomainOnly) {
      const domain = URLNormalizer.getDomain(url);
      if (domain !== this.seedDomain) {
        return false;
      }
    }
    
    // Check file extension
    const urlObj = new URL(url);
    const pathname = urlObj.pathname.toLowerCase();
    const ext = pathname.split('.').pop();
    if (ext && this.SKIP_EXTENSIONS.has(ext)) {
      return false;
    }
    
    // Skip common non-HTML resources
    if (pathname.includes('/api/') || 
        pathname.includes('/cdn-cgi/') ||
        pathname.startsWith('/download/')) {
      return false;
    }
    
    return true;
  }
}