import { defaultConfig } from '../config/default';
import { CrawlerWorker } from './core/workers';


async function main() {
  console.log('='.repeat(60));
  console.log('  DISTRIBUTED WEB CRAWLER');
  console.log('  Horizontally Scalable - Fault Tolerant');
  console.log('='.repeat(60));
  console.log();
  
  // Create worker 
  const worker = new CrawlerWorker(defaultConfig);
  
  //  shutdown handling
  const shutdown = async () => {
    console.log('\nReceived shutdown signal...');
    await worker.shutdown();
    process.exit(0);
  };
  
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  

  process.on('uncaughtException', async (error) => {
    console.error('Uncaught Exception:', error);
    await worker.shutdown();
    process.exit(1);
  });
  
  process.on('unhandledRejection', async (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    await worker.shutdown();
    process.exit(1);
  });
  
  try {
    await worker.initialize();
    await worker.start();
  } catch (error) {
    console.error('Fatal error:', error);
    await worker.shutdown();
    process.exit(1);
  }
}


main().catch(console.error);