require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../src/config/db');

async function main() {
  console.log('🌱 Starting database seeding...');

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing');
  }

  await db.connect({ url: process.env.DATABASE_URL });

  const existingUser = await db.orm.public.User.where({ email: 'demo@example.com' }).first();

  const hashedPassword = await bcrypt.hash('Password123!', 10);
  const demoUser = existingUser || await db.orm.public.User.create({
    email: 'demo@example.com',
    password: hashedPassword,
    createdAt: new Date().toISOString(),
  });

  if (existingUser) {
    console.log('👤 Demo user already exists');
  } else {
    console.log(`👤 Demo user ready: ${demoUser.email}`);
  }

  const sampleProducts = [
    { name: 'Sony WH-1000XM5 Headphones', url: 'https://www.amazon.in/sony-wh1000xm5', price: 299.99 },
    { name: 'Logitech MX Master 3S Mouse', url: 'https://www.amazon.in/logitech-mx-master-3s', price: 99.99 },
    { name: 'Dell 27" 4K USB-C Monitor', url: 'https://www.amazon.in/dell-27-4k-monitor', price: 450.0 },
    { name: 'Keychron K2 Mechanical Keyboard', url: 'https://www.amazon.in/keychron-k2', price: 79.99 },
    { name: 'Apple iPad Air (M2)', url: 'https://www.amazon.in/apple-ipad-air-m2', price: 599.0 },
  ];

  for (const prodData of sampleProducts) {
    const product = await db.orm.public.Product.where({ url: prodData.url }).first();

    const createdProduct = product || await db.orm.public.Product.create({
      url: prodData.url,
      site: prodData.url.includes('amazon') ? 'amazon' : 'unknown',
      currency: 'INR',
      status: 'pending',
      active: true,
      checkInterval: 360,
      title: prodData.name,
      nextCheckAt: new Date().toISOString(),
    });

    const existingAlert = await db.orm.public.PriceAlert.where({
      userId: demoUser.id,
      productId: createdProduct.id,
    }).first();

    if (!existingAlert) {
      await db.orm.public.PriceAlert.create({
        userId: demoUser.id,
        productId: createdProduct.id,
        targetPrice: prodData.price * 0.9,
        isPublic: true,
      });
    }

    const productId = createdProduct.id;
    let simulatedPrice = prodData.price;

    for (let day = 60; day >= 0; day--) {
      const date = new Date();
      date.setDate(date.getDate() - day);

      const fluctuation = (Math.random() * 0.04 - 0.02) * simulatedPrice;
      simulatedPrice = parseFloat((simulatedPrice + fluctuation).toFixed(2));

      await db.orm.public.PriceSnapshot.create({
        productId,
        price: simulatedPrice,
        scrapedAt: date.toISOString(),
      });
    }

    console.log(`📦 Seeded product and alert: ${prodData.name}`);
  }

  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    if (db && typeof db.disconnect === 'function') {
      await db.disconnect();
    }
  });