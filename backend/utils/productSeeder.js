import Product from '../models/productModel.js';
import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';

dotenv.config();

const sampleProducts = [
  {
    name: "Rice",
    pricePerKg: 5,
    timePerKgMinutes: 2
  },
  {
    name: "Wheat",
    pricePerKg: 4,
    timePerKgMinutes: 1.5
  },
  {
    name: "Corn",
    pricePerKg: 6,
    timePerKgMinutes: 3
  },
  {
    name: "Chilli",
    pricePerKg: 10,
    timePerKgMinutes: 5
  },
  {
    name: "Turmeric",
    pricePerKg: 12,
    timePerKgMinutes: 4
  }
];

const seedProducts = async () => {
    try {
        await connectDB();

        console.log('🌱 Seeding products...');

        for (const productData of sampleProducts) {
            const product = await Product.findOneAndUpdate(
                { name: productData.name },
                productData,
                {
                    new: true,
                    upsert: true
                }
            );
            console.log(`✅ Product created/updated: ${product.name} - ₹${product.pricePerKg}/kg`);
        }

        console.log('✅ All products seeded successfully!');
        process.exit();
    } catch (error) {
        console.error('❌ Product Seeder Error:', error);
        process.exit(1);
    }
};

seedProducts();