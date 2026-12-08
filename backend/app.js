import cors from 'cors';
import express from 'express';
import requestLogger from './middleware/requestLogger.js';
import errorHandler, { notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import hubRoutes from './routes/hubRoutes.js';
import parcelRoutes from './routes/parcelRoutes.js';

const app = express();

app.use(requestLogger);
app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin(origin, callback) {
    const localDevelopmentOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
    if (!origin || localDevelopmentOrigin) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
}));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
