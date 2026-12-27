import 'dotenv/config';

async function seed() {
  console.log('Seeding PriceTracker demo data...');

  // 1. Upsert a demo user (if your products belong to a user)
  // 2. Upsert sample products (e.g., headphones, mechanical keyboard, monitor)
  //    with realistic targetPrice, lastPrice, isPublic, and shareSlug
  // 3. Insert historical price snapshots so charts and savings reports look rich
  // 4. Seed sample notification channels if none exist for the demo user

  console.log('Seed completed.');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });