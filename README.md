# Distributed Web Crawler

A horizontally scalable, fault-tolerant web crawler built with TypeScript, Kafka, Redis, and MongoDB.

## Features

- **Horizontal Scalability**: Add workers for linear performance increase
- **Distributed Deduplication**: Redis-based atomic URL tracking
- **Fault Tolerance**: Automatic recovery from node failures
- **Persistent Queue**: Kafka ensures no work is lost
- **BFS Crawling**: Level-by-level page discovery
- **Rate Limiting**: Polite crawling with per domain delays
- **Complete Coverage**: Guaranteed to crawl all discoverable URLs

## Architecture

```
Workers ↔ Kafka (Queue) ↔ Workers
         ↕
       Redis (Visited URLs)
         ↕
      MongoDB (Content)
```

## Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose (for infrastructure)
- Or manual installation of Kafka, Redis, MongoDB

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo>
cd web-crawler
npm install
```

### 2. Start Infrastructure

```bash
# Start Kafka, Redis, and MongoDB
docker-compose up -d

# Wait for services to be healthy
docker-compose ps
```

### 3. Build the Project

```bash
npm run build
```

### 4. Run Single Worker

```bash
npm start
```

### 5. Run Multiple Workers (Horizontal Scaling)

Open multiple terminals and run:

```bash
# Terminal 1
WORKER_ID=worker-1 npm start

# Terminal 2
WORKER_ID=worker-2 npm start

# Terminal 3
WORKER_ID=worker-3 npm start
```

Each worker will automatically join the Kafka consumer group and start processing URLs.

## Configuration

Edit `config/default.ts` or use environment variables:

```bash
# Crawler settings
SEED_URL=https://ipfabric.io/
MAX_DEPTH=3

# Infrastructure
KAFKA_BROKERS=localhost:9092
REDIS_HOST=localhost
MONGODB_URI=mongodb://localhost:27017
```

## Development

```bash
# Run in development mode with auto-reload
npm run dev

# Build for production
npm run build

# Clean build artifacts
npm run clean
```

## Monitoring

### Check Redis (Visited URLs)

```bash
docker exec -it web-crawler-redis-1 redis-cli
> DBSIZE
```

### Check MongoDB (Crawled Pages)

```bash
docker exec -it web-crawler-mongodb-1 mongosh web_crawler
> db.pages.countDocuments()
> db.pages.find().limit(5)
```

### Check Kafka (Queue)

```bash
docker exec -it web-crawler-kafka-1 kafka-topics.sh \
  --bootstrap-server localhost:9092 \
  --list
```

## How It Scales

1. **Add Worker**: Start new instance with unique WORKER_ID
2. **Auto-Rebalance**: Kafka redistributes partitions
3. **Linear Speedup**: Performance scales with number of workers
4. **No Coordination**: Workers operate independently

## Testing the Setup

After starting the crawler, you should see:

```
=== CRAWLER STATISTICS ===
Worker ID: worker-1
Runtime: 30.00s
URLs Processed: 45
URLs Queued: 120
URLs Failed: 2
URLs Skipped: 8
Throughput: 1.50 URLs/s
========================
```

## Troubleshooting

### Kafka Connection Failed

```bash
# Check if Kafka is running
docker-compose ps kafka

# View Kafka logs
docker-compose logs kafka
```

### Redis Connection Failed

```bash
# Test Redis connection
docker exec -it web-crawler-redis-1 redis-cli ping
```

### MongoDB Connection Failed

```bash
# Test MongoDB connection
docker exec -it web-crawler-mongodb-1 mongosh --eval "db.adminCommand('ping')"
```

## Project Structure

```
web-crawler/
├── src/
│   ├── core/
│   │   ├── worker.ts           # Main worker logic
│   │   ├── fetcher.ts          # HTTP client
│   │   ├── parser.ts           # HTML parsing
│   ├── storage/
│   │   ├── queue.ts            # Kafka wrapper
│   │   ├── visited.ts          # Redis tracker
│   │   └── database.ts         # MongoDB client
│   ├── utils/
│   │   ├── normalizer.ts       # URL normalization
│   │   ├── url-filter.ts       # URL filtering
│   │   └── rate-limiter.ts     # Rate limiting
│   ├── types.ts                # TypeScript interfaces
│   └── index.ts                # Entry point
├── config/
│   └── default.ts              # Configuration
├── docker-compose.yml          # Infrastructure setup
├── tsconfig.json              # TypeScript config
└── package.json               # Dependencies

```

## Design Decisions

### Why Kafka?
- High throughput (100k+ msgs/sec)
- Persistent, fault-tolerant
- Auto rebalancing consumer groups

### Why Redis?
- O(1) lookups for visited URLs
- Atomic SET NX operations
- Distributed across workers

### Why MongoDB?
- Flexible schema for HTML content
- Horizontal scaling with sharding


### Why BFS?
- Finds important pages faster
- Better load distribution
- Natural depth limiting

## License

MIT