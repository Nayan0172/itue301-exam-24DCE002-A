import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import app from './app.js';
import { connectDB } from './config/db.js';
import { registerNotificationListener } from './listeners/notificationListener.js';

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });

export async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required. Add it to backend/.env before starting the API.');
  }

  await connectDB();
  registerNotificationListener();
  const port = Number(process.env.PORT) || 5000;
  return app.listen(port, () => {
    console.log(`[SERVER] SwiftParcel API listening on http://localhost:${port}`);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer().catch((error) => {
    console.error(`[SERVER] ${error.message}`);
    process.exitCode = 1;
  });
}
