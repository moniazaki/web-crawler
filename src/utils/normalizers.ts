import { URL } from 'url';
import { createHash } from 'crypto';

/**
 * URL Normalization utilities
 * 
 */
export class URLNormalizer {
  static normalize(urlString: string): string {
    try {
      const url = new URL(urlString);
      
      // Lowercase domain and host
      url.protocol = url.protocol.toLowerCase();
      url.hostname = url.hostname.toLowerCase();
      
      // Remove default ports
      if ((url.protocol === 'http:' && url.port === '80') ||
          (url.protocol === 'https:' && url.port === '443')) {
        url.port = '';
      }
      
      // Remove fragment
      url.hash = '';
      
      // Sort query parameters
      const params = Array.from(url.searchParams.entries())
        .sort(([a], [b]) => a.localeCompare(b));
      url.search = '';
      params.forEach(([key, value]) => url.searchParams.append(key, value));
      
      // Remove trailing slash 
      let normalized = url.toString();
      if (normalized.endsWith('/') && url.pathname !== '/') {
        normalized = normalized.slice(0, -1);
      }
      
      return normalized;
    } catch (error) {
      throw new Error(`Invalid URL: ${urlString}`);
    }
  }
  
  /**
   * Resolve relative URL against base URL
   */
  static resolve(baseUrl: string, relativeUrl: string): string {
    try {
      return new URL(relativeUrl, baseUrl).toString();
    } catch (error) {
      throw new Error(`Cannot resolve URL: ${relativeUrl} against ${baseUrl}`);
    }
  }
  
  /**
   * Extract domain from URL
   */
  static getDomain(urlString: string): string {
    try {
      return new URL(urlString).hostname;
    } catch (error) {
      throw new Error(`Invalid URL: ${urlString}`);
    }
  }
  
  /**
   * Check if URL is valid HTTP/HTTPS
   */
  static isValidHttpUrl(urlString: string): boolean {
    try {
      const url = new URL(urlString);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
  
  /**
   * Generate hash for URL 
   */
  static hash(urlString: string): string {
    return createHash('md5').update(urlString).digest('hex');
  }
}