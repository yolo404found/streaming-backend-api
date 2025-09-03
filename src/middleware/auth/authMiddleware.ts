import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../../config/database';
import { User } from '../../models/entities';
import { config } from '../../config';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export const authMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
        error: 'UNAUTHORIZED',
      });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
        error: 'UNAUTHORIZED',
      });
      return;
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
    
    // Get user from database
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: decoded.userId },
      select: [
        'id',
        'email',
        'username',
        'displayName',
        'bio',
        'avatarUrl',
        'coverImageUrl',
        'role',
        'status',
        'isVerified',
        'isEmailVerified',
        'lastLoginAt',
        'lastActiveAt',
        'counters',
        'preferences',
        'socialLinks',
        'createdAt',
        'updatedAt',
      ],
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'User not found',
        error: 'UNAUTHORIZED',
      });
      return;
    }

    if (user.status !== 'active') {
      res.status(403).json({
        success: false,
        message: 'Account is not active',
        error: 'FORBIDDEN',
      });
      return;
    }

    // Update last active timestamp
    user.lastActiveAt = new Date();
    await userRepository.save(user);

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: 'Invalid access token',
        error: 'UNAUTHORIZED',
      });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: 'Access token has expired',
        error: 'TOKEN_EXPIRED',
      });
      return;
    }

    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
    });
  }
};

export const optionalAuthMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.substring(7);

    if (!token) {
      next();
      return;
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
    
    // Get user from database
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: decoded.userId },
      select: [
        'id',
        'email',
        'username',
        'displayName',
        'bio',
        'avatarUrl',
        'coverImageUrl',
        'role',
        'status',
        'isVerified',
        'isEmailVerified',
        'lastLoginAt',
        'lastActiveAt',
        'counters',
        'preferences',
        'socialLinks',
        'createdAt',
        'updatedAt',
      ],
    });

    if (user && user.status === 'active') {
      req.user = user;
    }

    next();
  } catch (error) {
    // For optional auth, we don't throw errors, just continue without user
    next();
  }
};
