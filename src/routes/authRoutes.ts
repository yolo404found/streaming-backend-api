import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authMiddleware } from '../middleware';
import { validateRequest } from '../middleware/validation/validationMiddleware';
import { authSchemas } from '../utils/validation/schemas';

const router = Router();
const authController = new AuthController();

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         email:
 *           type: string
 *           format: email
 *         username:
 *           type: string
 *         displayName:
 *           type: string
 *         bio:
 *           type: string
 *         avatarUrl:
 *           type: string
 *         coverImageUrl:
 *           type: string
 *         role:
 *           type: string
 *           enum: [user, streamer, moderator, admin]
 *         status:
 *           type: string
 *           enum: [active, inactive, suspended, banned]
 *         isVerified:
 *           type: boolean
 *         isEmailVerified:
 *           type: boolean
 *         lastLoginAt:
 *           type: string
 *           format: date-time
 *         lastActiveAt:
 *           type: string
 *           format: date-time
 *         counters:
 *           type: object
 *           properties:
 *             followers:
 *               type: integer
 *             following:
 *               type: integer
 *             streams:
 *               type: integer
 *             totalViews:
 *               type: integer
 *             totalLikes:
 *               type: integer
 *         preferences:
 *           type: object
 *         socialLinks:
 *           type: array
 *           items:
 *             type: object
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *             token:
 *               type: string
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         error:
 *           type: string
 *         details:
 *           type: array
 *           items:
 *             type: string
 */

// Public routes
router.post(
  '/register',
  validateRequest({ body: authSchemas.register }),
  authController.register
);

router.post(
  '/login',
  validateRequest({ body: authSchemas.login }),
  authController.login
);

// Protected routes
router.get(
  '/profile',
  authMiddleware,
  authController.getProfile
);

router.put(
  '/profile',
  authMiddleware,
  validateRequest({ body: authSchemas.updateProfile }),
  authController.updateProfile
);

router.put(
  '/change-password',
  authMiddleware,
  validateRequest({ body: authSchemas.changePassword }),
  authController.changePassword
);

router.post(
  '/refresh-token',
  authMiddleware,
  authController.refreshToken
);

export default router;
