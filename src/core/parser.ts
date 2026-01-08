import * as cheerio from 'cheerio';
import { URLNormalizer } from '../utils/normalizers';

/**
 * HTML Parser >>> extracts links 
 */
export class HTMLParser {
  static extractLinks(html: string, baseUrl: string): string[] {
    const $ = cheerio.load(html);
    const links: string[] = [];
    
    
    $('a[href]').each((_, elem) => {
      const href = $(elem).attr('href');
      if (href && href.trim()) {
        try {
          const absoluteUrl = URLNormalizer.resolve(baseUrl, href);
          links.push(absoluteUrl);
        } catch (error) {

        }
      }
    });
    
    return [...new Set(links)]; 
  }
  
  /**
   * Extract metadata 
   */
  static extractMetadata(html: string): {
    title?: string;
    description?: string;
    keywords?: string[];
  } {
    const $ = cheerio.load(html);
    
    return {
      title: $('title').first().text().trim() || undefined,
      description: $('meta[name="description"]').attr('content') || undefined,
      keywords: $('meta[name="keywords"]').attr('content')?.split(',').map(k => k.trim())
    };
  }
}