# 🏷️ PriceTracker — E-Commerce Price Monitoring & Statistical Analysis Platform

[![Node.js](https://img.shields.io/badge/Node.js-v18+-68a063?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-v5.2-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-v15+-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma ORM](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Puppeteer](https://img.shields.io/badge/Puppeteer-Stealth-00D8A5?style=for-the-badge&logo=puppeteer&logoColor=white)](https://pptr.dev/)
[![pg--boss](https://img.shields.io/badge/pg--boss-Queue%20Worker-orange?style=for-the-badge)](https://github.com/timgit/pg-boss)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue?style=for-the-badge)](./backend/package.json)

> **PriceTracker** is a modular e-commerce price monitoring, statistical price analysis, and multi-channel alerting platform. Powered by headless browser automation, rolling window statistical analysis, cross-platform product identity matching, and an asynchronous PostgreSQL-backed job queue.

---

## 📑 Table of Contents

- [Key Capabilities](#-key-capabilities)
- [System Architecture](#-system-architecture)
- [Project & Directory Structure](#-project--directory-structure)
- [Directory & Component Details](#-directory--component-details)
- [Database Models & Schema](#-database-models--schema)
- [REST API Reference](#-rest-api-reference)
- [Background Workers & Job Queue](#-background-workers--job-queue)
- [Anti-Scraping & Resiliency Architecture](#-anti-scraping--resiliency-architecture)
- [Security & Protective Guards](#-security--protective-guards)
- [Environment Configuration](#-environment-configuration)
- [Getting Started & Local Development](#-getting-started--local-development)
- [Running Automated Tests](#-running-automated-tests)
- [Demo & Screenshots](#-demo--screenshots)
- [Roadmap & Enhancements](#-roadmap--enhancements)

---

## ⚡ Key Capabilities

- **Automated Anti-Detection Scraping**: Headless browser automation utilizing `puppeteer-extra` with `puppeteer-extra-plugin-stealth`, randomized jitter delays, CAPTCHA detection, availability parsers, and diagnostic error screenshot capture.
- **Statistical Price Analysis**: Computes rolling 30-day arithmetic means, variance, sample standard deviation, and volatility coefficients to emit automated buying advisory signals (`STRONG_BUY`, `BUY`, `HOLD`, `WAIT`).
- **"Ditto" Cross-Store Product Matching**: Employs Sørensen–Dice n-gram token similarity and title normalization to correlate identical product SKUs across conflicting storefronts (e.g., Amazon vs. Flipkart).
- **Multi-Channel Notification Dispatcher**: Asynchronous alerting engine dispatching real-time notifications to **Email** (SMTP via Nodemailer), **Discord Webhooks** (rich embeds), **Telegram Bots**, and custom HTTP **Webhooks**.
- **PostgreSQL-Native Distributed Queues**: Backed by `pg-boss`, providing zero-external-dependency job queues with transaction safety, automatic retries, debouncing, and batch worker processing.
- **Financial Savings Accounting**: Tracks price-when-tracked against alert-trigger prices to log historic lifetime consumer savings metrics.
- **Network SSRF Guard & Request Validation**: Pre-flight DNS validation prevents intranet/loopback scanning (SSRF protection), coupled with tiered rate-limiting, Helmet HTTP security headers, and schema validation via Zod.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer["Clients & Integrations"]
        WebApp["Web / Mobile App"]
        PublicUser["Public Shared Links"]
        ExternalWebhook["Third-Party Webhooks"]
    end

    subgraph SecurityIngress["Security & Middleware Stack"]
        Helmet["Helmet Security Headers"]
        RateLimiter["express-rate-limit (Auth / API / Public)"]
        SSRF["SSRF Guard (DNS Resolution & IP Filter)"]
        AuthJWT["JWT Authentication Guard"]
        ZodValidator["Zod Input Validation"]
    end

    subgraph ApplicationCore["Express.js Core Application"]
        Router["API Routing Layer"]
        Controllers["Controllers (Product, Auth, Savings, Insights)"]
        Services["Services (Price Intelligence, Ditto Matcher, Savings)"]
    end

    subgraph JobQueueLayer["Asynchronous Worker Tier (pg-boss)"]
        CronSched["Cron Scheduler (check-price / UPDATE_TRENDING)"]
        WorkerCheckPrice["Worker: check-price"]
        WorkerPriceUpdated["Worker: PRICE_UPDATED"]
        WorkerPriceDropped["Worker: PRICE_DROPPED"]
        WorkerDitto["Worker: PRODUCT_CREATED"]
        WorkerSavings["Worker: LOG_SAVINGS"]
    end

    subgraph ScraperEngine["Scraper Engine (Puppeteer Stealth)"]
        AmazonScraper["Amazon Extractor"]
        FlipkartScraper["Flipkart Extractor"]
        PriceParser["Price Parser & Sanitizer"]
    end

    subgraph StorageLayer["Data & Persistence"]
        Postgres[(PostgreSQL 15+ Database)]
        PrismaORM["Prisma ORM Client"]
    end

    subgraph DispatchTier["Multi-Channel Notification Engine"]
        EmailChan["Nodemailer (SMTP)"]
        DiscordChan["Discord Embed Webhooks"]
        TelegramChan["Telegram Bot API"]
        GenericWebhook["HTTP Webhook Dispatcher"]
    end

    WebApp --> RateLimiter --> AuthJWT --> ZodValidator --> Router
    PublicUser --> RateLimiter --> Router
    Router --> Controllers --> Services
    Controllers --> SSRF --> ScraperEngine
    Controllers --> PrismaORM --> Postgres

    CronSched --> WorkerCheckPrice
    WorkerCheckPrice --> ScraperEngine
    ScraperEngine --> AmazonScraper & FlipkartScraper --> PriceParser
    PriceParser --> PrismaORM
    WorkerCheckPrice --> WorkerPriceUpdated

    WorkerPriceUpdated --> Services
    WorkerPriceUpdated --> WorkerPriceDropped & WorkerSavings
    WorkerPriceDropped --> DispatchTier
    DispatchTier --> EmailChan & DiscordChan & TelegramChan & GenericWebhook

    WorkerDitto --> Services
    Services --> PrismaORM
```

### Frontend

The frontend is a React 19 single-page application built with Vite. It uses Tailwind CSS for styling, TanStack Query for server-state and API caching, Axios for requests to the Express API, and Recharts for price and savings visualizations.

---

## 📂 Project & Directory Structure

The codebase is organized in a modular structure separating concerns across routing, business logic, background workers, scrapers, data models, and notification adapters:

```
pricetracker/
├── backend/
│   ├── .env.example                           # Sample environment configuration template
│   ├── .gitattributes                         # Git line endings & attribute rules
│   ├── .gitignore                             # Ignored dependencies, debug artifacts & local files
│   ├── index.js                               # Application bootstrap & server initialization
│   ├── package.json                           # NPM dependencies, scripts & project metadata
│   ├── package-lock.json                      # Locked dependency tree
│   ├── prisma.config.ts                       # Prisma configuration & runtime settings
│   ├── tsconfig.json                          # TypeScript configuration
│   │
│   ├── prisma/                                # Database schema & ORM contracts
│   │   ├── contract.prisma                    # Declarative Prisma schema & relational models
│   │   ├── contract.json                      # Emitted JSON schema representation
│   │   └── contract.d.ts                      # Generated TypeScript definitions
│   │
│   ├── src/                                   # Application source code
│   │   ├── app.js                             # Express application assembly & global middlewares
│   │   │
│   │   ├── channels/                          # Multi-channel notification adapters
│   │   │   ├── discord.js                     # Discord webhook rich embed integration
│   │   │   ├── email.js                       # SMTP transport using Nodemailer
│   │   │   ├── telegram.js                    # Telegram Bot API markdown dispatcher
│   │   │   └── webhook.js                     # Outbound REST HTTP webhook caller
│   │   │
│   │   ├── config/                            # Core runtime configurations
│   │   │   ├── db.js                          # Database connection pool & ORM client provider
│   │   │   └── env.js                         # Environment variable constants
│   │   │
│   │   ├── controllers/                       # HTTP route request handlers
│   │   │   ├── auth.js                        # User registration, login & JWT generation
│   │   │   ├── insight.js                     # Product analytics, volatility & buying signal controller
│   │   │   ├── notificationChannel.js         # User notification channels CRUD controller
│   │   │   ├── product.js                     # Product catalog, tracking schedules & snapshots
│   │   │   ├── public.js                      # Unauthenticated public product viewing
│   │   │   ├── savings.js                     # Aggregated user cost-savings analytics
│   │   │   └── trending.js                    # Top price-drop trending leaderboard
│   │   │
│   │   ├── events/                            # Internal event constants
│   │   │   └── eventNames.js                  # Shared event identifier definitions
│   │   │
│   │   ├── jobs/                              # Background workers & pg-boss queues
│   │   │   ├── queue.js                       # Queue runner, worker registrations & cron schedules
│   │   │   ├── checkPrice.js                  # Product price polling & scraper execution
│   │   │   ├── computeStats.js                # Rolling 30-day standard deviation & signal calculator
│   │   │   ├── logSavings.js                  # Price difference calculation & financial auditing
│   │   │   ├── matchProducts.js               # Cross-platform product similarity worker
│   │   │   ├── notifyChannels.js              # Channel fan-out worker for price drops
│   │   │   └── updateTrending.js              # Periodic 7-day discount ranking refresher
│   │   │
│   │   ├── middlewares/                       # Express middleware pipeline
│   │   │   ├── auth.js                        # JWT verification & payload attachment
│   │   │   ├── errorHandler.js                # Centralized exception formatter & status code mapper
│   │   │   ├── rateLimiter.js                 # API, Auth, and Public request rate-limiting
│   │   │   ├── ssrfGuard.js                   # DNS resolving guard against intranet & private IPs
│   │   │   └── validate.js                    # Generic Zod schema validation middleware
│   │   │
│   │   ├── models/                            # Domain schemas & business object definitions
│   │   │   └── product.js                     # Product creation & scheduling validation schemas
│   │   │
│   │   ├── routes/                            # Modular Express router endpoints
│   │   │   ├── auth.js                        # /api/auth routes
│   │   │   ├── insight.js                     # /api/products/:id/insight routes
│   │   │   ├── notificationChannel.js         # /api/notifications/channels routes
│   │   │   ├── product.js                     # /api/products routes
│   │   │   ├── public.js                      # /api/public routes
│   │   │   ├── savings.js                     # /api/users routes
│   │   │   └── trending.js                    # /api/trending routes
│   │   │
│   │   ├── scrapers/                          # Headless browser & HTML parsing tier
│   │   │   ├── amazon.js                      # Amazon India/Global stealth parser & selectors
│   │   │   ├── flipkart.js                    # Flipkart stealth parser, rupee matcher & selectors
│   │   │   └── priceParser.js                 # Price regex extractor & normalization utilities
│   │   │
│   │   ├── services/                          # Business logic & domain computation
│   │   │   ├── notification.js                # Notification dispatch orchestrator
│   │   │   ├── notificationdispatcher.js      # Channel fan-out routing service
│   │   │   ├── price.js                       # Price evaluation, alert triggers & DB updates
│   │   │   ├── priceIntelligence.js           # Math engine: variance, std-dev, buy/wait signals
│   │   │   ├── productMatcher.js              # "Ditto" cross-platform token similarity matcher
│   │   │   └── savingsReport.js               # User lifetime savings aggregation
│   │   │
│   │   ├── utils/                             # Shared utility libraries
│   │   │   ├── jobStats.js                    # In-memory worker statistics tracker
│   │   │   ├── logger.js                      # Pino high-performance structured logger
│   │   │   ├── normalizeTitle.js              # Product title sanitizer & noise stripper
│   │   │   └── similarity.js                  # Sørensen–Dice bigram coefficient calculator
│   │   │
│   │   └── validations/                       # Zod validation schemas
│   │       └── schemas.js                     # Auth, request params & body schema rules
│   │
│   └── tests/                                 # Automated Jest test suites
│       ├── healthAndPublic.test.js              # Supertest API integration tests
│       ├── normalizeTitle.test.js             # Title cleaner regex & token test suite
│       ├── priceIntelligence.test.js          # Math & statistical signal computation tests
│       ├── priceParser.test.js                # Currency extraction regex & edge-case tests
│       └── similarity.test.js                 # Dice coefficient algorithm & matching tests
│
├── frontend/
│   ├── package.json                           # Vite scripts and React dependencies
│   ├── vite.config.js
│   └── src/
│       ├── api/                                # Axios API clients
│       ├── components/                         # Shared UI and product components
│       ├── hooks/                              # Document title and data hooks
│       ├── pages/                              # Dashboard and application routes
│       └── App.jsx                             # Frontend route definitions
│
├── docs/
│   └── screenshots/                            # Captured UI screenshots
│       ├── landing-hero.png
│       └── landing-hero-mobile.png
│
├── .gitignore                                 # Root Git ignore rules
└── README.md                                  # Repository documentation (This file)
```
AFTER ADDING SOME THING NEW IN PRISMA RUN THIS STEPS 
STEP 1- UPDATE
npm run contract:emit
STEP 2- MIGRATION PLAN
npx prisma migration plan --name ANYNAME
STEP 3- CHECK THE STATUS
npm run migration:status
STEP 4- APPLY IT TO DATABASE
npm run migration:apply
---

## 🔍 Directory & Component Details

### 1. `src/controllers/`
Handles incoming HTTP requests, decodes validated payloads, invokes corresponding domain services, and returns consistent JSON responses:
- [`auth.js`](./backend/src/controllers/auth.js): User registration with bcrypt password hashing, login authentication, and JWT signing.
- [`product.js`](./backend/src/controllers/product.js): Full lifecycle management of tracked products (create, view, list, delete, update per-product intervals, and view history).
- [`insight.js`](./backend/src/controllers/insight.js): Computes real-time analytical buying metrics (`STRONG_BUY`, `BUY`, `HOLD`, `WAIT`) for any given product ID.
- [`savings.js`](./backend/src/controllers/savings.js): Aggregates total financial savings recorded for the authenticated user.
- [`trending.js`](./backend/src/controllers/trending.js): Serves the top products experiencing the highest price drops over the last 7 days.
- [`notificationChannel.js`](./backend/src/controllers/notificationChannel.js): Manages alerting endpoints (Discord webhooks, Telegram chat IDs, Emails).
- [`public.js`](./backend/src/controllers/public.js): Exposes rate-limited, read-only product previews for public sharing.

### 2. `src/services/`
Encapsulates business operations without coupling to the HTTP transport:
- [`priceIntelligence.js`](./backend/src/services/priceIntelligence.js): Calculates 30-day average, sample standard deviation $\sigma$, volatility coefficient $V = \frac{\sigma}{\mu} \times 100$, and issues recommendation labels.
- [`productMatcher.js`](./backend/src/services/productMatcher.js): "Ditto Engine" that normalizes titles, extracts character bigrams, calculates Sørensen–Dice coefficient, and records cross-platform alternative product pairings when confidence exceeds $0.60$.
- [`price.js`](./backend/src/services/price.js): Evaluates whether a new scraped price crosses user thresholds and triggers de-duplicated alert dispatches.

### 3. `src/scrapers/`
Scraping modules utilizing Puppeteer with stealth enhancements:
- [`amazon.js`](./backend/src/scrapers/amazon.js): Multi-selector price extractor for Amazon. Detects "Robot Check" / CAPTCHA markers, out-of-stock indicators, applies human-like randomized jitter delays (1.5s - 3.5s), and captures diagnostic screenshots on failures.
- [`flipkart.js`](./backend/src/scrapers/flipkart.js): Flipkart-tailored extractor with multi-class fallbacks, rupee symbol regex parsers, "Buy Now" button scanning, and out-of-stock handlers.
- [`priceParser.js`](./backend/src/scrapers/priceParser.js): Sanitizes raw currency strings into clean integer/float values.

### 4. `src/jobs/`
Asynchronous job pipeline powered by `pg-boss`:
- [`queue.js`](./backend/src/jobs/queue.js): Coordinates queue lifecycles, cron schedules (`check-price` every 5 min, `UPDATE_TRENDING` every 6 hrs), and registers event consumers.
- [`checkPrice.js`](./backend/src/jobs/checkPrice.js): Worker that executes Puppeteer against products due for checking, saving new `PriceSnapshot` rows.
- [`notifyChannels.js`](./backend/src/jobs/notifyChannels.js): Fans out price drop alerts to all enabled communication channels for affected users.
- [`matchProducts.js`](./backend/src/jobs/matchProducts.js): Triggered upon `PRODUCT_CREATED` to identify cross-platform counterpart items.
- [`logSavings.js`](./backend/src/jobs/logSavings.js): Records money saved when an alert fires below the initial target price.
- [`updateTrending.js`](./backend/src/jobs/updateTrending.js): Periodically recalculates the 7-day biggest price drops across the catalog.

### 5. `src/middlewares/`
- [`auth.js`](./backend/src/middlewares/auth.js): Decodes bearer JWT tokens, verifies expiration, and populates `req.user`.
- [`ssrfGuard.js`](./backend/src/middlewares/ssrfGuard.js): Defends against Server-Side Request Forgery by performing pre-flight DNS lookups on submitted product URLs and rejecting loopback (`127.0.0.1`, `localhost`) or private RFC-1918 addresses.
- [`rateLimiter.js`](./backend/src/middlewares/rateLimiter.js): Protects against brute-force attacks and scraper spam with windowed IP limiting.
- [`validate.js`](./backend/src/middlewares/validate.js): Intercepts request payloads (`body`, `params`, or `query`) and validates against Zod schemas.

---

## 🗄️ Database Models & Schema

The system utilizes PostgreSQL managed through **Prisma ORM** (`prisma/contract.prisma`):

| Model | Table Name | Purpose | Key Attributes / Relations |
| :--- | :--- | :--- | :--- |
| **`User`** | `users` | User credentials & accounts | `id`, `email`, `password`, `createdAt`, `products[]`, `priceAlerts[]` |
| **`Product`** | `products` | Monitored item catalog | `id`, `url`, `site`, `currency`, `status`, `active`, `checkInterval`, `nextCheckAt`, `lastCheckedAt`, `title` |
| **`PriceAlert`** | `price_alerts` | User-configured price threshold | Compound PK `[userId, productId]`, `targetPrice`, `lastNotifiedPrice` |
| **`PriceSnapshot`** | `price_snapshots` | Historical price time-series | `id`, `productId`, `price`, `scrapedAt` |
| **`ProductStats`** | `product_stats` | Pre-computed analytics | `productId` (unique), `avg30d`, `stdDev30d`, `lowestEver`, `highestEver`, `volatilityScore`, `label` |
| **`NotificationChannel`**| `NotificationChannel` | User dispatch endpoints | `id`, `userId`, `type` (`EMAIL`, `DISCORD`, `TELEGRAM`, `WEBHOOK`), `destination`, `enabled` |
| **`SavingsLog`** | `SavingsLog` | Financial auditing log | `id`, `userId`, `productId`, `priceWhenTracked`, `priceAtAlert`, `savingsAmount`, `createdAt` |
| **`TrendingCache`** | `TrendingCache` | 7-day biggest price drop cache| `id`, `productId` (unique), `dropPercent7d`, `computedAt` |
| **`ProductMatch`** | `ProductMatch` | Cross-store alternative links | `id`, `productId`, `matchedProductId`, `confidenceScore` |

---

## 📡 REST API Reference

### 🔐 Authentication (`/api/auth`)

| Method | Endpoint | Protection | Description | Request Sample |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Rate Limited (10/hr) | Create a new user account | `{"email": "user@example.com", "password": "StrongPassword123"}` |
| `POST` | `/api/auth/login` | Rate Limited (5/15m) | Authenticate user & get JWT | `{"email": "user@example.com", "password": "StrongPassword123"}` |

### 📦 Products & Tracking (`/api/products`)

| Method | Endpoint | Protection | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | JWT + Rate Limit | List all products tracked by the authenticated user |
| `POST` | `/api/products` | JWT + SSRF Guard + Zod | Add new URL to track with target price |
| `GET` | `/api/products/:id` | JWT + Rate Limit | Retrieve single product details |
| `PATCH` | `/api/products/:id` | JWT + Rate Limit | Update product metadata |
| `PATCH` | `/api/products/:id/schedule`| JWT + Zod | Update interval (`checkInterval`) or pause tracking (`active`) |
| `DELETE` | `/api/products/:id` | JWT + Rate Limit | Stop tracking and delete product |
| `GET` | `/api/products/:id/history` | JWT + Rate Limit | Retrieve historical price snapshots for charting |
| `GET` | `/api/products/:id/alternatives` | JWT + Rate Limit | Retrieve cross-platform counterpart matches |

### 📊 Intelligence & Analytics

| Method | Endpoint | Protection | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products/:id/insight` | JWT + Zod | Get 30-day stats, volatility, and Buy/Wait signals |
| `GET` | `/api/trending` | JWT + Rate Limit | Retrieve top 20 trending price drops over last 7 days |
| `GET` | `/api/users/me/savings-report` | JWT + Rate Limit | Get aggregate lifetime money saved and recent discount logs |

### 🔔 Notification Channels (`/api/notifications/channels`)

| Method | Endpoint | Protection | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications/channels` | JWT + Rate Limit | Get the authenticated user's configured notification channels |
| `POST` | `/api/notifications/channels` | JWT + Rate Limit | Register new channel (`EMAIL`, `DISCORD`, `TELEGRAM`, `WEBHOOK`) |
| `DELETE` | `/api/notifications/channels/:id` | JWT + Rate Limit | Remove a notification channel |

### 🌐 Public & System Endpoints

| Method | Endpoint | Protection | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | System health check (`{"status": "ok"}`) |
| `GET` | `/` | Public | Base service status probe |
| `GET` | `/api/public/products/:slug` | Rate Limited (Stricter) | Public shareable summary of tracked product |
| `GET` | `/api/stats/jobs` | JWT Protected | In-memory background worker throughput counters |

Swagger UI is available at [`http://localhost:5000/api-docs`](http://localhost:5000/api-docs) while the backend is running. Endpoint operations will appear as Swagger annotations are added to the route files.

---

## ⚙️ Background Workers & Job Queue

Background operations are executed by `pg-boss` queues running directly on your PostgreSQL database without requiring a separate Redis cluster:

```
[Cron: */5 * * * *] ──> check-price ──> [Scrape URL]
                                              │
                              (If Price Changed)
                                              ▼
                                        PRICE_UPDATED
                                       ┌──────┴────────────────┐
                                       ▼                       ▼
                              computeProductStats        evaluateAlert()
                                                               │
                                                       (If Target Met)
                                                               ▼
                                              ┌────────────────┴────────────────┐
                                              ▼                                 ▼
                                        PRICE_DROPPED                      LOG_SAVINGS
                                     (Fan-out to Channels)             (Audit Cost Savings)
```

1. **`check-price`**: Iterates through active products due for polling based on `checkInterval` and `nextCheckAt`.
2. **`PRICE_UPDATED`**: Emitted when a new price snapshot is saved. Recalculates statistical moving averages and evaluates whether any user's `targetPrice` condition is satisfied.
3. **`PRICE_DROPPED`**: Consumed by [`notifyChannels.js`](./backend/src/jobs/notifyChannels.js) to dispatch rich alerts to configured channels without blocking the scraper.
4. **`PRODUCT_CREATED`**: Triggers the Ditto Matching Engine ([`matchProducts.js`](./backend/src/jobs/matchProducts.js)) to compute cross-store pairings.
5. **`LOG_SAVINGS`**: Records the exact savings differential between initial tracked price and current drop.
6. **`UPDATE_TRENDING`**: Runs every 6 hours (`0 */6 * * *`) to compute 7-day price percentage drops across the whole catalog.

---

## 🛡️ Anti-Scraping & Resiliency Architecture

Automated e-commerce scrapers encounter bot protection measures. PriceTracker employs targeted resiliency strategies:

- **Stealth Plugin**: Bypasses browser fingerprint checks (`navigator.webdriver`, WebGL, Chrome runtime spoofing) via `puppeteer-extra-plugin-stealth`.
- **Randomized Jitter Delays**: Injects non-deterministic waiting periods (between 1,500ms and 3,500ms) before page evaluation to mimic human interaction.
- **CAPTCHA & Block Detection**: Detects CAPTCHA signatures early and raises typed errors (`BLOCKED_BY_CAPTCHA`) rather than crashing the worker or recording corrupt zero prices.
- **Availability & Out of Stock Handlers**: Explicitly tags `PRODUCT_UNAVAILABLE` when items are out of stock.
- **Visual Diagnostics**: If `DEBUG_SCRAPER_SCREENSHOTS=true`, full-page screenshots are saved to `debug/scraper-errors/` upon selector extraction failures for easy debugging.

---

## 🔒 Security & Protective Guards

1. **SSRF Guard (`ssrfGuard.js`)**: Prevents attackers from using the server as a proxy to scan local network infrastructure or cloud metadata services (`169.254.169.254`, `localhost`, `10.x.x.x`, `192.168.x.x`).
2. **Tiered Rate Limiting**:
   - `authLimiter`: Strict 5 requests per 15 minutes on `/api/auth/login` to prevent brute-force attacks.
   - `registerLimiter`: 10 accounts per hour per IP.
   - `apiLimiter`: 100 requests per 15 minutes on authenticated routes.
   - `publicLimiter`: Stricter limits on public preview routes.
3. **Data Integrity via Zod**: Strict runtime schema contracts guarantee that product URLs are well-formed and target prices are positive numbers.
4. **Helmet Security**: Automatically configures secure HTTP response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`).

---

## 🔧 Environment Configuration

Create a `.env` file in the `backend/` directory using the provided template:

```env
# ==============================================================================
# SERVER CONFIGURATION
# ==============================================================================
PORT=5000
NODE_ENV=development

# ==============================================================================
# DATABASE & QUEUES (PostgreSQL >= 15 Required)
# ==============================================================================
DATABASE_URL="postgresql://postgres:password@localhost:5432/pricetracker?schema=public"

# ==============================================================================
# AUTHENTICATION & SECURITY
# ==============================================================================
JWT_SECRET="replace_with_a_long_cryptographically_secure_random_string"
JWT_EXPIRES_IN="7d"

# ==============================================================================
# BACKGROUND WORKER & SCHEDULING
# ==============================================================================
ENABLE_PRICE_SCHEDULE=true
PRICE_CHECK_SCHEDULE="*/5 * * * *"

# ==============================================================================
# NOTIFICATION CHANNELS (SMTP / EMAIL)
# ==============================================================================
EMAIL_HOST="smtp.mailtrap.io"
EMAIL_PORT=2525
EMAIL_USER="your_smtp_username"
EMAIL_PASS="your_smtp_password"
EMAIL_FROM="PriceTracker Alerts <alerts@pricetracker.local>"

# ==============================================================================
# DEBUGGING & LOGGING
# ==============================================================================
LOG_LEVEL="info"
DEBUG_SCRAPER_SCREENSHOTS=false
```

---

## 🚀 Getting Started & Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) (v20.19.0+ or v22.12.0+; required by Vite 8)
- [PostgreSQL](https://www.postgresql.org/) (v15.0 or higher)
- NPM

### 1. Configure and start the backend
```bash
git clone https://github.com/your-username/pricetracker.git
cd pricetracker/backend
npm install
# Edit .env with your PostgreSQL connection string and required secrets.
```

Create the backend environment file:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux, use `cp .env.example .env` instead.

Prepare the database and optionally seed development data:
```bash
npm run prisma:generate
npm run migration:status
npm run migration:apply
# Optional, for a development database only:
npm run seed
```

Start the API and background workers:
```bash
npm run dev
```
The server listens on port `5000` by default. Keep this terminal running.

### 2. Start the frontend

In a second terminal:
```text
cd pricetracker/frontend
npm install
```
Set `VITE_API_URL=http://localhost:5000` in `frontend/.env`, then run:
```bash
npm run dev
```
Vite prints the frontend URL when it starts (normally `http://localhost:5173`). Open it in a browser and sign in to access protected views.

Run frontend quality checks from `frontend/` in another terminal:
```bash
npm run lint
npm run build
```

---

## 🧪 Running Automated Tests

Run the backend tests from the `backend/` directory:

```bash
cd backend
npm test
npx jest --watch
npx jest --coverage
```

### Test Suites Included:
- **HTTP Integration Tests** ([`tests/healthAndPublic.test.js`](./backend/tests/healthAndPublic.test.js)): Exercises the health endpoint, a missing public product, and unauthenticated notification-channel access through Supertest.
- **Price Intelligence Tests** ([`tests/priceIntelligence.test.js`](./backend/tests/priceIntelligence.test.js)): Tests 30-day moving window calculations, variance, standard deviation, and `STRONG_BUY` signal accuracy.
- **Price Parsing Tests** ([`tests/priceParser.test.js`](./backend/tests/priceParser.test.js)): Validates extraction from strings with currency symbols (`₹`, `$`, `,`).
- **Product Title Normalizer Tests** ([`tests/normalizeTitle.test.js`](./backend/tests/normalizeTitle.test.js)): Ensures punctuation, noise terms, and storage variations are standardized.
- **Similarity Tests** ([`tests/similarity.test.js`](./backend/tests/similarity.test.js)): Validates Sørensen–Dice n-gram matching tolerances.

---

## 📸 Demo & Screenshots

The following screenshots show the public landing-page hero at desktop and mobile widths:

![PriceTracker landing page hero at desktop width](./docs/screenshots/landing-hero.png)

![PriceTracker landing page hero at mobile width](./docs/screenshots/landing-hero-mobile.png)

Dashboard, trending, savings, notification settings, and shared-deal screenshots are not included yet; they require a running backend and suitable authenticated/demo data.

---

## 🗺️ Roadmap & Enhancements

- [x] Multi-platform price scraping (Amazon & Flipkart)
- [x] Asynchronous queuing & event-driven architecture via `pg-boss`
- [x] Statistical price analysis & buy/wait recommendation engine
- [x] "Ditto" cross-platform product similarity pairing
- [x] Multi-channel alerting (Email, Discord, Telegram, Webhook)
- [x] SSRF guard and rate-limiting security layers
- [x] User-configurable per-product check schedules (custom intervals via `PATCH /api/products/:id/schedule`)
- [ ] Rotating proxy pool integration for high-frequency scraping
- [ ] Interactive price history chart frontend (React / Next.js)
- [ ] Browser extension for one-click product tracking

---

## 📄 License

This project is licensed under the [ISC License](./backend/package.json).
