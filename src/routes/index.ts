import { Router } from 'express';
import authRoutes from './authRoutes';
import streamRoutes from './streamRoutes';
import commentRoutes from './commentRoutes';
import chatRoutes from './chatRoutes';
import agoraRoutes from './agoraRoutes';

const router = Router();

// API routes
router.use('/auth', authRoutes);
router.use('/streams', streamRoutes);
router.use('/streams', commentRoutes); // Comments are nested under streams
router.use('/chat', chatRoutes);
router.use('/agora', agoraRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Pikmi Streaming API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

export default router;
