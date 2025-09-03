import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../models/entities';
import { AuthenticatedRequest, asyncHandler, CustomError } from '../middleware';
import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';

export class AuthController {
  private userRepository = AppDataSource.getRepository(User);

  /**
   * @swagger
   * /api/auth/register:
   *   post:
   *     summary: Register a new user
   *     tags: [Authentication]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - email
   *               - username
   *               - displayName
   *               - password
   *             properties:
   *               email:
   *                 type: string
   *                 format: email
   *               username:
   *                 type: string
   *                 minLength: 3
   *                 maxLength: 30
   *               displayName:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 100
   *               password:
   *                 type: string
   *                 minLength: 8
   *                 maxLength: 128
   *               bio:
   *                 type: string
   *                 maxLength: 500
   *     responses:
   *       201:
   *         description: User registered successfully
   *       400:
   *         description: Validation error
   *       409:
   *         description: User already exists
   */
  public register = asyncHandler(async (req: Request, res: Response) => {
    const { email, username, displayName, password, bio } = req.body;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: [{ email }, { username }],
    });

    if (existingUser) {
      throw new CustomError(
        existingUser.email === email ? 'Email already exists' : 'Username already exists',
        409
      );
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = this.userRepository.create({
      email,
      username,
      displayName,
      password: hashedPassword,
      bio: bio || '',
      emailVerificationToken: uuidv4(),
      counters: {
        followers: 0,
        following: 0,
        streams: 0,
        totalViews: 0,
        totalLikes: 0,
      },
      preferences: {
        notifications: {
          email: true,
          push: true,
          streamAlerts: true,
          chatMessages: true,
        },
        privacy: {
          showOnlineStatus: true,
          allowDirectMessages: true,
          showFollowers: true,
        },
      },
      socialLinks: [],
    });

    const savedUser = await this.userRepository.save(user);

    // Generate JWT token
    const token = jwt.sign(
      { userId: savedUser.id },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    // Remove password from response
    const { password: _, ...userResponse } = savedUser;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: userResponse,
        token,
      },
    });
  });

  /**
   * @swagger
   * /api/auth/login:
   *   post:
   *     summary: Login user
   *     tags: [Authentication]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - email
   *               - password
   *             properties:
   *               email:
   *                 type: string
   *                 format: email
   *               password:
   *                 type: string
   *     responses:
   *       200:
   *         description: Login successful
   *       401:
   *         description: Invalid credentials
   *       403:
   *         description: Account not active
   */
  public login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    // Find user by email
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new CustomError('Invalid email or password', 401);
    }

    // Check if account is active
    if (user.status !== 'active') {
      throw new CustomError('Account is not active', 403);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new CustomError('Invalid email or password', 401);
    }

    // Update last login
    user.lastLoginAt = new Date();
    user.lastActiveAt = new Date();
    await this.userRepository.save(user);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    // Remove password from response
    const { password: _, ...userResponse } = user;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        token,
      },
    });
  });

  /**
   * @swagger
   * /api/auth/profile:
   *   get:
   *     summary: Get user profile
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Profile retrieved successfully
   *       401:
   *         description: Unauthorized
   */
  public getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;

    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: { user },
    });
  });

  /**
   * @swagger
   * /api/auth/profile:
   *   put:
   *     summary: Update user profile
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               displayName:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 100
   *               bio:
   *                 type: string
   *                 maxLength: 500
   *               avatarUrl:
   *                 type: string
   *                 format: uri
   *               coverImageUrl:
   *                 type: string
   *                 format: uri
   *               socialLinks:
   *                 type: array
   *                 items:
   *                   type: object
   *                   properties:
   *                     platform:
   *                       type: string
   *                     url:
   *                       type: string
   *                       format: uri
   *     responses:
   *       200:
   *         description: Profile updated successfully
   *       401:
   *         description: Unauthorized
   *       400:
   *         description: Validation error
   */
  public updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const { displayName, bio, avatarUrl, coverImageUrl, socialLinks } = req.body;

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Update user fields
    if (displayName !== undefined) user.displayName = displayName;
    if (bio !== undefined) user.bio = bio;
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
    if (coverImageUrl !== undefined) user.coverImageUrl = coverImageUrl;
    if (socialLinks !== undefined) user.socialLinks = socialLinks;

    const updatedUser = await this.userRepository.save(user);

    // Remove password from response
    const { password: _, ...userResponse } = updatedUser;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: userResponse },
    });
  });

  /**
   * @swagger
   * /api/auth/change-password:
   *   put:
   *     summary: Change user password
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - currentPassword
   *               - newPassword
   *             properties:
   *               currentPassword:
   *                 type: string
   *               newPassword:
   *                 type: string
   *                 minLength: 8
   *                 maxLength: 128
   *     responses:
   *       200:
   *         description: Password changed successfully
   *       401:
   *         description: Unauthorized or invalid current password
   *       400:
   *         description: Validation error
   */
  public changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const { currentPassword, newPassword } = req.body;

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new CustomError('Current password is incorrect', 401);
    }

    // Hash new password
    const saltRounds = 12;
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    user.password = hashedNewPassword;
    await this.userRepository.save(user);

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  });

  /**
   * @swagger
   * /api/auth/refresh-token:
   *   post:
   *     summary: Refresh JWT token
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Token refreshed successfully
   *       401:
   *         description: Unauthorized
   */
  public refreshToken = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;

    // Generate new JWT token
    const token = jwt.sign(
      { userId },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: { token },
    });
  });
}
