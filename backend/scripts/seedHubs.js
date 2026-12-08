import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connectDB } from '../config/db.js';
import Hub from '../models/Hub.js';

dotenv.config();

const seedHubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Distribution Hub', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'Vadodara South Hub', city: 'Vadodara', pincode: '390007', isOperational: false },
];

export default async function seedHubData() {
  for (const hub of seedHubs) {
    await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  connectDB()
    .then(seedHubData)
    .then(() => console.log('[SEED] Hub data is ready.'))
    .catch((error) => {
      console.error(`[SEED] ${error.message}`);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
