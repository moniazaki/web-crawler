import { Kafka, Producer, Consumer, EachMessagePayload } from 'kafkajs';
import { CrawlerConfig } from '../../config/default';
import { CrawlTask } from '../types';
import { URLNormalizer } from '../utils/normalizers';

/**
 * URL Queue using Kafka
 */
export class URLQueue {
  private kafka: Kafka;
  private producer: Producer;
  private consumer: Consumer;
  private config: CrawlerConfig;
  
  constructor(config: CrawlerConfig) {
    this.config = config;
    this.kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers
    });
    this.producer = this.kafka.producer();
    this.consumer = this.kafka.consumer({ 
      groupId: config.kafka.groupId,
      maxWaitTimeInMs: config.worker.maxPollInterval
    });
  }
  
  /**
   * Connect to Kafka
   */
  async connect(): Promise<void> {
    await this.producer.connect();
    await this.consumer.connect();
    await this.consumer.subscribe({ 
      topic: this.config.kafka.topic,
      fromBeginning: false 
    });
    console.log('Connected to Kafka');
  }
  
  /**
   * Disconnect from Kafka
   */
  async disconnect(): Promise<void> {
    await this.consumer.disconnect();
    await this.producer.disconnect();
    console.log('Disconnected from Kafka');
  }
  
  /**
   * Push URL to queue 
   */
  async push(task: CrawlTask): Promise<void> {
    const domain = URLNormalizer.getDomain(task.url);
    await this.producer.send({
      topic: this.config.kafka.topic,
      messages: [{
        key: domain, 
        value: JSON.stringify(task)
      }]
    });
  }
  
  /**
   * Push multiple URLs to queue
   */
  async pushBatch(tasks: CrawlTask[]): Promise<void> {
    if (tasks.length === 0) return;
    
    const messages = tasks.map(task => ({
      key: URLNormalizer.getDomain(task.url),
      value: JSON.stringify(task)
    }));
    
    await this.producer.send({
      topic: this.config.kafka.topic,
      messages
    });
  }
  
  /**
   * Push failed URL to dead letter queue
   */
  async pushToDeadLetter(task: CrawlTask, error: string): Promise<void> {
    await this.producer.send({
      topic: this.config.kafka.deadLetterTopic,
      messages: [{
        key: URLNormalizer.getDomain(task.url),
        value: JSON.stringify({ ...task, error, timestamp: Date.now() })
      }]
    });
  }
  
  /**
   * Consume URLs from queue
   */
  async consume(handler: (task: CrawlTask) => Promise<void>): Promise<void> {
    await this.consumer.run({
      eachMessage: async ({ message }: EachMessagePayload) => {
        if (!message.value) return;
        
        try {
          const task: CrawlTask = JSON.parse(message.value.toString());
          await handler(task);
        } catch (error) {
          console.error('Error processing message:', error);
          throw error;
        }
      }
    });
  }
}