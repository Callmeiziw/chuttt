import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { runMigrations } from './db/runMigrations';
import { createSocketServer } from './socket/socketServer';
import { initTtlService } from './services/ttlService';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import conversationRoutes from './routes/conversations';
import groupRoutes from './routes/groups';
import fileRoutes from './routes/files';

// Run DB migrations on startup
runMigrations();

const app = express();
const httpServer = createServer(app);

// Security middleware
app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use('/api', apiLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/files', fileRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Error handler (must be last)
app.use(errorHandler);

// Socket.io
const io = createSocketServer(httpServer);

// TTL service for auto-destruction
initTtlService(io);

const PORT = Number(env.PORT);
httpServer.listen(PORT, () => {
  console.log(`Chuttt server running on http://localhost:${PORT}`);
});
