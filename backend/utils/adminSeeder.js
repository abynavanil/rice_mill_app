import User from '../models/userModel.js';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';

dotenv.config();

const seedAdmin = async () => {
    try {
        // 1. Validate that all required environment variables are defined
        const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PHONE } = process.env;
        if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_PHONE) {
            console.error('❌ Error: Please define ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_PHONE in your .env file.');
            process.exit(1);
        }

        await connectDB();

        // 2. Hash the password from the .env file
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt);

        // 3. Use findOneAndUpdate with upsert to create or update the admin user.
        // This is idempotent and safer than checking for existence first.
        const adminUser = await User.findOneAndUpdate(
            { email: ADMIN_EMAIL }, // Find user by email
            { // Data to insert or update
                name: 'Admin User',
                email: ADMIN_EMAIL,
                password: hashedPassword,
                phone: ADMIN_PHONE,
                role: 'admin',
            },
            { 
                new: true,      // Return the modified document
                upsert: true    // Create a new document if no match is found
            }
        );

        if (adminUser) {
            console.log('✅ Admin user created or updated successfully!');
            console.log(`   Email: ${adminUser.email}`);
        }
        process.exit();
    } catch (error) {
        console.error('❌ Seeder Error:', error);
        process.exit(1);
    }
};

seedAdmin();