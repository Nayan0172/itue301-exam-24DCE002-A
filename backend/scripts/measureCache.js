import { performance } from 'node:perf_hooks';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import request from 'supertest';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import { cache } from '../controllers/hubController.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

async function measureRequest() {
  const start = performance.now();
  const response = await request(app).get('/api/v1/hubs');
  const elapsed = performance.now() - start;
  if (response.status !== 200) throw new Error(`Hub request failed with status ${response.status}.`);
  return { cache: response.headers['x-cache'], milliseconds: Number(elapsed.toFixed(2)) };
}

export async function measureCache() {
  await connectDB();
  try {
    const misses = [];
    for (let index = 0; index < 3; index += 1) {
      cache.del('hubs:all');
      misses.push(await measureRequest());
    }

    const hits = [];
    for (let index = 0; index < 3; index += 1) {
      hits.push(await measureRequest());
    }
    const average = (samples) => Number((samples.reduce((total, item) => total + item.milliseconds, 0) / samples.length).toFixed(2));
    console.log(JSON.stringify({ misses, averageMissMs: average(misses), hits, averageHitMs: average(hits) }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  measureCache().catch((error) => {
    console.error(`[CACHE-MEASURE] ${error.message}`);
    process.exitCode = 1;
  });
}
