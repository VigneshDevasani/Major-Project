import express from 'express';
import cors from 'cors';
import internshipRoutes from './routes/internshipRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Allow requests from the React frontend (supports Vite 5173 or configured CLIENT_URL 3000)
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://localhost:5173',
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// Parse incoming JSON request bodies into req.body
app.use(express.json());

// Health check endpoint to verify the server is alive
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'InternHub API server is healthy and running',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Public & Protected API routes
app.use('/api/internships', internshipRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Fallback handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handler
app.use(errorHandler);

export default app;
