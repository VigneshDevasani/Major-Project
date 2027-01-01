import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Internship from '../models/Internship.js';
import { SAMPLE_INTERNSHIPS } from '../../../globalP/src/data/internships.js';

const seedInternships = async () => {
  try {
    await connectDB();

    if (!Array.isArray(SAMPLE_INTERNSHIPS) || SAMPLE_INTERNSHIPS.length === 0) {
      throw new Error('SAMPLE_INTERNSHIPS dataset is empty or could not be loaded.');
    }

    const operations = SAMPLE_INTERNSHIPS.map((item) => ({
      updateOne: {
        filter: { id: item.id },
        update: { $set: item },
        upsert: true,
      },
    }));

    const result = await Internship.bulkWrite(operations, { ordered: false });
    const totalInDb = await Internship.countDocuments();

    console.log('Internship seeding completed successfully:');
    console.log(`- Source records processed: ${SAMPLE_INTERNSHIPS.length}`);
    console.log(`- Newly inserted (upserted): ${result.upsertedCount}`);
    console.log(`- Existing matched: ${result.matchedCount}`);
    console.log(`- Existing updated (modified): ${result.modifiedCount}`);
    console.log(`- Total internships in database: ${totalInDb}`);
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('MongoDB connection closed.');
    }
  }
};

seedInternships();
