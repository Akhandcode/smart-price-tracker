# API Reference — PriceTracker

Base URL (dev): `http://localhost:5000`  
Auth: `Authorization: Bearer <token>` header, unless marked **Public**.

---

## Auth

### POST /api/auth/register
- **Status:** [WORKING]
- **Auth:** Public
- **Body:**
```json
{
  "email": "newadminid123@gmail.com",
  "password": "12345"
}
```
- **Response 201:**
```json
{
  "id": 1,
  "email": "newadminid123@gmail.com",
  "createdAt": "2026-10-03T06:12:00.000Z"
}
```
- **Response 400 (duplicate email):**
```json
{
  "error": "Email already registered"
}
```

---

### POST /api/auth/login
- **Status:** [WORKING]
- **Auth:** Public
- **Body:**
```json
{
  "email": "newadminid123@gmail.com",
  "password": "12345"
}
```
- **Response 200:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoibmV3YWRtaW5pZDEyM0BnbWFpbC5jb20iLCJpYXQiOjE3OTExMzkxMDQsImV4cCI6MTc5MTc0MzkwNH0.qQH_M7HhAk5vg-oMUSnQu9SfaeXb5kLaqFBIGyZwL7c"
}
```
- **Response 401 (invalid credentials):**
```json
{
  "error": "Invalid email or password"
}
```
- **Response 429 (rate limited):**
```json
{
  "error": "Too many login attempts. Please try again after 15 minutes."
}
```

---

### GET /api/auth/me
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "id": 1,
  "email": "newadminid123@gmail.com"
}
```
- **Response 401 (unauthorized):**
```json
{
  "error": "Access denied. No token provided."
}
```

---

## Products

### POST /api/products
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Body:**
```json
{
  "url": "https://www.amazon.in/dp/B0FDL3VZR8",
  "targetPrice": 249999
}
```
- **Response 201:**
```json
{
  "message": "Product added and scraping job queued",
  "product": {
    "id": 65,
    "url": "https://www.amazon.in/dp/B0FDL3VZR8"
  },
  "jobId": "929e58a3-1606-4bc7-8743-7271f3088acf"
}
```
- **Response 400 (unsupported host / SSRF blocked):**
```json
{
  "error": "Host not supported"
}
```

---

### GET /api/products
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Query params:** `?page=1&limit=20`
- **Response 200:**
```json
{
  "data": [
    {
      "id": 43,
      "url": "https://www.amazon.in/dp/B0HBWD5257",
      "site": "amazon",
      "currency": "INR",
      "status": "active",
      "active": true,
      "checkInterval": 360,
      "nextCheckAt": "2026-10-05 04:08:07.818+05:30",
      "lastCheckedAt": "2026-10-04 22:08:07.818+05:30",
      "imageUrl": "https://m.media-amazon.com/images/I/51qMph8L5ZL._SL1080_.jpg",
      "lastPrice": 2599,
      "shareSlug": null,
      "isPublic": false,
      "title": "boAt Airdopes Prime 701 ANC, w/Crest AI, 46dB Hybrid ANC, 50Hr Battery, Real Spatial Audio, Multidevice Connect, Bluetooth Earbuds, smart TWS Ear Buds Wireless Earphones with mic (Smart Blue)",
      "targetPrice": 50000,
      "label": "STRONG_BUY"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 22
}
```

---

### GET /api/products/:id
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "id": 43,
  "url": "https://www.amazon.in/dp/B0HBWD5257",
  "site": "amazon",
  "currency": "INR",
  "status": "active",
  "active": true,
  "checkInterval": 360,
  "nextCheckAt": "2026-10-05 04:08:07.818+05:30",
  "lastCheckedAt": "2026-10-04 22:08:07.818+05:30",
  "imageUrl": "https://m.media-amazon.com/images/I/51qMph8L5ZL._SL1080_.jpg",
  "lastPrice": 2599,
  "shareSlug": null,
  "isPublic": false,
  "title": "boAt Airdopes Prime 701 ANC, w/Crest AI, 46dB Hybrid ANC, 50Hr Battery, Real Spatial Audio, Multidevice Connect, Bluetooth Earbuds, smart TWS Ear Buds Wireless Earphones with mic (Smart Blue)"
}
```
- **Response 404:**
```json
{
  "error": "Product not found"
}
```

---

### PATCH /api/products/:id/schedule
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Body:**
```json
{
  "active": false,
  "checkInterval": 120
}
```
- **Response 200:**
```json
{
  "message": "Product schedule updated",
  "product": {
    "id": 40,
    "url": "https://www.amazon.in/dp/B09G9F55CG",
    "site": "amazon",
    "currency": "INR",
    "status": "failed",
    "active": false,
    "checkInterval": 120,
    "nextCheckAt": "2026-10-05 06:11:48.006+05:30",
    "lastCheckedAt": "2026-10-05 00:11:48.006+05:30",
    "imageUrl": null,
    "lastPrice": null,
    "shareSlug": null,
    "isPublic": false,
    "title": null
  }
}
```
- **Response 400 (validation error):**
```json
{
  "error": "Check interval must be at least 60 minutes"
}
```

---

### DELETE /api/products/:id
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "message": "Product deleted successfully"
}
```
- **Response 404:**
```json
{
  "error": "Product alert not found or unauthorized"
}
```

---

### GET /api/products/:id/history
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Query params:** `?range=30d`
- **Response 200:**
```json
{
  "product": {
    "id": 43,
    "title": "boAt Airdopes Prime 701 ANC, w/Crest AI...",
    "site": "amazon",
    "currency": "INR",
    "lastPrice": 2599,
    "active": true
  },
  "history": [
    {
      "id": 61,
      "productId": 43,
      "price": 2599,
      "scrapedAt": "2026-09-20 02:29:45.201465+05:30"
    },
    {
      "id": 833,
      "productId": 43,
      "price": 2599,
      "scrapedAt": "2026-10-04 22:08:07.813644+05:30"
    }
  ]
}
```

---

### GET /api/products/:id/insight
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "productId": 50,
  "url": "https://www.amazon.in/dp/B098XT65BC",
  "currentPrice": 629,
  "insights": {
    "id": 4,
    "productId": 50,
    "avg30d": 640.76,
    "stdDev30d": 9.84,
    "lowestEver": 629,
    "highestEver": 649,
    "volatilityScore": 1.54,
    "label": "STRONG_BUY",
    "computedAt": "2026-10-04 22:05:44.738+05:30"
  }
}
```
- **Response 404 (not enough data yet):**
```json
{
  "error": "Insights not yet computed for this product. Check back after the first price update!"
}
```

---

### GET /api/products/:id/alternatives
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "productId": 66,
  "alternatives": [
    {
      "productId": 67,
      "title": "Samsung Galaxy Z Fold7 5G (Jetblack, 256 GB) (12 GB RAM)",
      "site": "flipkart",
      "url": "https://www.flipkart.com/samsung-galaxy-z-fold7-5g-black-256-gb/p/itmd67f8c5016fd9",
      "confidenceScore": 0.8571428571428571
    }
  ]
}
```

---

### POST /api/products/:id/refresh
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "message": "Price refresh queued successfully!"
}
```
- **Response 429 (cooldown active):**
```json
{
  "error": "Too many refresh requests. Please try again later."
}
```

---

## Intelligence & Analytics

### GET /api/trending
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Query params:** `?limit=20`
- **Response 200:**
```json
[
  {
    "id": 10,
    "productId": 61,
    "dropPercent7d": 1.96,
    "computedAt": "2026-10-04T18:00:12.585853Z",
    "product": {
      "id": 61,
      "title": "Logitech MX Master 3S Mouse",
      "url": "https://www.amazon.in/logitech-mx-master-3s",
      "site": "amazon",
      "currency": "INR",
      "status": "failed",
      "active": true,
      "checkInterval": 360,
      "imageUrl": null,
      "lastPrice": null,
      "lastCheckedAt": "2026-10-04 22:09:32.404+05:30",
      "nextCheckAt": "2026-10-05 04:09:32.404+05:30",
      "shareSlug": null,
      "isPublic": false
    }
  },
  {
    "id": 11,
    "productId": 64,
    "dropPercent7d": 1.32,
    "computedAt": "2026-10-04T18:00:12.594907Z",
    "product": {
      "id": 64,
      "title": "Apple iPad Air (M2)",
      "url": "https://www.amazon.in/apple-ipad-air-m2",
      "site": "amazon",
      "currency": "INR",
      "status": "failed",
      "active": true,
      "checkInterval": 360,
      "imageUrl": null,
      "lastPrice": null
    }
  }
]
```

---

### GET /api/users/me/savings-report
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "userId": 1,
  "totalDealsMatched": 12,
  "totalSavings": 893189,
  "breakdown": [
    {
      "productId": 52,
      "priceWhenTracked": 55000,
      "priceAtAlert": 1999,
      "savingsAmount": 53001,
      "date": "2026-09-22T17:47:34.468567Z"
    },
    {
      "productId": 65,
      "priceWhenTracked": 249999,
      "priceAtAlert": 144999,
      "savingsAmount": 105000,
      "date": "2026-10-04T17:27:03.569189Z"
    }
  ]
}
```

---

## Notification Channels

### POST /api/notifications/channels
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Body:**
```json
{
  "type": "DISCORD",
  "destination": "https://discord.com/api/webhooks/1551295096022896903/sample_token"
}
```
- **Response 201:**
```json
{
  "id": 14,
  "userId": 1,
  "type": "DISCORD",
  "destination": "https://discord.com/api/webhooks/1551295096022896903/sample_token",
  "enabled": true,
  "createdAt": "2026-10-05 00:11:32.546117+05:30",
  "updatedAt": "2026-10-05 00:11:32.546117+05:30"
}
```
- **Response 400 (unsupported type / invalid format):**
```json
{
  "error": "Invalid notification channel destination or type"
}
```

---

### GET /api/notifications/channels
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
[
  {
    "id": 2,
    "userId": 1,
    "type": "WEBHOOK",
    "destination": "https://webhook.site/sample-id",
    "enabled": true,
    "createdAt": "2026-09-20 23:37:04.559161+05:30",
    "updatedAt": "2026-09-20 23:37:04.559161+05:30"
  },
  {
    "id": 4,
    "userId": 1,
    "type": "EMAIL",
    "destination": "user@example.com",
    "enabled": true,
    "createdAt": "2026-09-21 00:14:29.774417+05:30",
    "updatedAt": "2026-09-21 00:14:29.774417+05:30"
  },
  {
    "id": 12,
    "userId": 1,
    "type": "DISCORD",
    "destination": "https://discord.com/api/webhooks/1551295096022896903/sample_token",
    "enabled": true,
    "createdAt": "2026-10-04 23:45:36.164922+05:30",
    "updatedAt": "2026-10-04 23:45:36.164922+05:30"
  }
]
```

---

### DELETE /api/notifications/channels/:id
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "message": "Channel removed"
}
```
- **Response 404:**
```json
{
  "error": "Channel not found"
}
```

---

### POST /api/notifications/channels/:id/test
- **Status:** [WORKING]
- **Auth:** Bearer Token
- **Response 200:**
```json
{
  "message": "Test notification sent successfully",
  "channelId": 12,
  "type": "DISCORD"
}
```
- **Response 500 (if webhook destination unreachable / expired):**
```json
{
  "error": "Request failed with status code 404"
}
```

---

## Public & System

### GET /health
- **Status:** [WORKING]
- **Auth:** Public
- **Response 200:**
```json
{
  "status": "ok"
}
```

---

### GET /api/public/products/:slug
- **Status:** [WORKING]
- **Auth:** Public
- **Example URL:** `/api/public/products/66f75d49bc20`
- **Response 200:**
```json
{
  "title": "Samsung Galaxy Z Fold7 5G Mobile with Galaxy AI (Blue Shadow, 12GB RAM, 256GB Storage), Ultra Sleek Design with 200MP Camera, Ultra-Smooth Gaming with Powerful Snapdragon 8 Elite, Google Gemini",
  "url": "https://www.amazon.in/dp/B0FDL3VZR8",
  "site": "amazon",
  "currency": "INR",
  "imageUrl": "https://m.media-amazon.com/images/I/619Z1QHCy-L._SL1500_.jpg",
  "lastPrice": 144999,
  "lastCheckedAt": "2026-10-04 23:28:33.955+05:30",
  "history": [
    {
      "id": 841,
      "productId": 66,
      "price": 144999,
      "scrapedAt": "2026-10-04 23:07:43.53093+05:30"
    }
  ]
}
```
- **Response 404:**
```json
{
  "error": "Public product not found or link expired"
}
```

---

### GET /api/stats/jobs
- **Status:** [WORKING]
- **Auth:** Admin only (`ADMIN_EMAILS` check)
- **Response 200 (Admin Token):**
```json
{
  "activeJobs": 12,
  "completedJobs": 450,
  "failedJobs": 3,
  "status": "healthy"
}
```
- **Response 403 (Non-admin token):**
```json
{
  "error": "Forbidden"
}
```

---

## Verified Integration Summary

| Category | Endpoint | Method | Status | Live Verified Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `/api/auth/register` | POST | **[WORKING]** | Creates user; handles duplicate email validation |
| **Auth** | `/api/auth/login` | POST | **[WORKING]** | Emits signed JWT; enforces 15m rate limiting |
| **Auth** | `/api/auth/me` | GET | **[WORKING]** | Returns user profile extracted from JWT claims |
| **Products** | `/api/products` | POST | **[WORKING]** | Enqueues pg-boss scraping job & returns `jobId` |
| **Products** | `/api/products` | GET | **[WORKING]** | Paginated product listing with latest prices |
| **Products** | `/api/products/:id` | GET | **[WORKING]** | Single product metadata & tracking state |
| **Products** | `/api/products/:id/schedule` | PATCH | **[WORKING]** | Updates `active` status & `checkInterval` |
| **Products** | `/api/products/:id` | DELETE | **[WORKING]** | Removes user's price alert; cleans orphaned products |
| **Products** | `/api/products/:id/history` | GET | **[WORKING]** | Returns chronological price snapshots |
| **Products** | `/api/products/:id/insight` | GET | **[WORKING]** | Computes 30d rolling stats, volatility & labels |
| **Products** | `/api/products/:id/alternatives` | GET | **[WORKING]** | Cross-platform matching (Amazon vs Flipkart) |
| **Products** | `/api/products/:id/refresh` | POST | **[WORKING]** | Dispatches immediate check-price job |
| **Analytics** | `/api/trending` | GET | **[WORKING]** | Top 7-day price drops with product details |
| **Analytics** | `/api/users/me/savings-report` | GET | **[WORKING]** | Cumulative savings & historical deal log |
| **Channels** | `/api/notifications/channels` | POST | **[WORKING]** | Configures Discord, Email, Webhook channels |
| **Channels** | `/api/notifications/channels` | GET | **[WORKING]** | Lists all user notification channels |
| **Channels** | `/api/notifications/channels/:id` | DELETE | **[WORKING]** | Deletes specific alert channel |
| **Channels** | `/api/notifications/channels/:id/test` | POST | **[WORKING]** | Dispatches test payload to adapter (Discord, etc.) |
| **Public** | `/health` | GET | **[WORKING]** | Public health check returning `{ status: "ok" }` |
| **Public** | `/api/public/products/:slug` | GET | **[WORKING]** | Public product view by share slug |
| **Admin** | `/api/stats/jobs` | GET | **[WORKING]** | Admin-only background queue telemetry |