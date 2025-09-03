import { Router } from 'express';
import { AgoraController } from '../controllers/agoraController';
import { authMiddleware } from '../middleware';
import { validateRequest } from '../middleware/validation/validationMiddleware';
import { agoraSchemas } from '../utils/validation/schemas';

const router = Router();
const agoraController = new AgoraController();

/**
 * @swagger
 * components:
 *   schemas:
 *     AgoraTokenResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             token:
 *               type: string
 *               description: Agora RTC token
 *             channelName:
 *               type: string
 *               description: Channel name
 *             uid:
 *               type: string
 *               description: User ID
 *             role:
 *               type: string
 *               enum: [publisher, subscriber]
 *               description: User role
 *             expirationTime:
 *               type: integer
 *               description: Token expiration time in seconds
 *     AgoraConfigResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             appId:
 *               type: string
 *               description: Agora App ID
 *             tokenExpirationTime:
 *               type: integer
 *               description: Default token expiration time
 *             privilegeExpirationTime:
 *               type: integer
 *               description: Default privilege expiration time
 */

// Public route for getting app configuration
router.get(
  '/config',
  agoraController.getConfig
);

// Public route for testing credentials
router.get(
  '/test',
  agoraController.testCredentials
);

// Protected route for generating tokens
router.post(
  '/token',
  authMiddleware,
  validateRequest({ body: agoraSchemas.generateToken }),
  agoraController.generateToken
);

export default router;
