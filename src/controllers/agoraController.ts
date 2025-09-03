import { Request, Response } from 'express';
import { AuthenticatedRequest, asyncHandler } from '../middleware';
import { AgoraService } from '../services/agora/agoraService';

export class AgoraController {
  private agoraService = AgoraService.getInstance();

  /**
   * @swagger
   * /api/agora/token:
   *   post:
   *     summary: Generate Agora RTC token
   *     tags: [Agora]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - channelName
   *               - uid
   *             properties:
   *               channelName:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 64
   *                 description: Agora channel name
   *               uid:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 255
   *                 description: User ID for the channel
   *               role:
   *                 type: string
   *                 enum: [publisher, subscriber]
   *                 default: subscriber
   *                 description: User role in the channel
   *               expirationTime:
   *                 type: integer
   *                 minimum: 1
   *                 maximum: 86400
   *                 default: 3600
   *                 description: Token expiration time in seconds (max 24 hours)
   *     responses:
   *       200:
   *         description: Token generated successfully
   *       400:
   *         description: Validation error
   *       401:
   *         description: Unauthorized
   *       500:
   *         description: Failed to generate token
   */
  public generateToken = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { channelName, uid, role = 'subscriber', expirationTime = 3600 } = req.body;

    // Validate channel name
    if (!this.agoraService.validateChannelName(channelName)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid channel name format',
        error: 'VALIDATION_ERROR',
      });
    }

    // Validate UID
    if (!this.agoraService.validateUid(uid)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid UID format',
        error: 'VALIDATION_ERROR',
      });
    }

    // Generate token - use string UID method for better uniqueness
    const tokenData = this.agoraService.generateRtcTokenWithStringUid({
      channelName,
      uid,
      role,
      expirationTime,
    });

    res.json({
      success: true,
      message: 'Token generated successfully',
      data: tokenData,
    });
  });

  /**
   * @swagger
   * /api/agora/config:
   *   get:
   *     summary: Get Agora app configuration
   *     tags: [Agora]
   *     responses:
   *       200:
   *         description: Configuration retrieved successfully
   */
  public getConfig = asyncHandler(async (req: Request, res: Response) => {
    const config = this.agoraService.getAppConfig();

    res.json({
      success: true,
      message: 'Configuration retrieved successfully',
      data: config,
    });
  });

  /**
   * @swagger
   * /api/agora/test:
   *   get:
   *     summary: Test Agora credentials
   *     tags: [Agora]
   *     responses:
   *       200:
   *         description: Test completed
   */
  public testCredentials = asyncHandler(async (req: Request, res: Response) => {
    const testResult = this.agoraService.testCredentials();

    res.json({
      success: testResult.success,
      message: testResult.message,
      data: testResult.details,
    });
  });
}
