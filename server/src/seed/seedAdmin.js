import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

/**
 * Controlled one-time admin provisioning script.
 * Reads ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD from environment variables.
 * Never hardcodes admin credentials or exposes passwords in logs.
 */
const seedAdmin = async () => {
  try {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error(
        'Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD in server/.env.'
      );
    }

    if (password.length < 8) {
      throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`Admin account already exists for ${email} (role: ${existing.role}).`);
      return;
    }

    await User.create({
      name,
      email,
      password,
      role: 'admin',
    });

    console.log(`Admin account provisioned successfully for ${email}.`);
  } catch (error) {
    console.error(`Admin provisioning failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('MongoDB connection closed.');
    }
  }
};

seedAdmin();
