import { Router } from 'express';
import { StreamController } from '../controllers/streamController';
import { authMiddleware } from '../middleware';
import { validateRequest } from '../middleware/validation/validationMiddleware';
import { streamSchemas } from '../utils/validation/schemas';

const router = Router();
const streamController = new StreamController();

/**
 * @swagger
 * components:
 *   schemas:
 *     Stream:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         status:
 *           type: string
 *           enum: [scheduled, live, ended, cancelled]
 *         streamKey:
 *           type: string
 *         channelName:
 *           type: string
 *         viewerCount:
 *           type: integer
 *         likeCount:
 *           type: integer
 *         commentCount:
 *           type: integer
 *         category:
 *           type: string
 *           enum: [gaming, music, sports, education, talk_show, cooking, art, technology, other]
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *         thumbnailUrl:
 *           type: string
 *         scheduledStartTime:
 *           type: string
 *           format: date-time
 *         actualStartTime:
 *           type: string
 *           format: date-time
 *         endTime:
 *           type: string
 *           format: date-time
 *         duration:
 *           type: integer
 *         settings:
 *           type: object
 *           properties:
 *             isPublic:
 *               type: boolean
 *             allowComments:
 *               type: boolean
 *             allowChat:
 *               type: boolean
 *             recordStream:
 *               type: boolean
 *             quality:
 *               type: string
 *               enum: [720p, 1080p, 4k]
 *             bitrate:
 *               type: integer
 *         analytics:
 *           type: object
 *         streamer:
 *           $ref: '#/components/schemas/User'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     StreamsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             streams:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Stream'
 *             total:
 *               type: integer
 *             page:
 *               type: integer
 *             limit:
 *               type: integer
 *             totalPages:
 *               type: integer
 */

// Public routes
router.get(
  '/',
  validateRequest({ query: streamSchemas.query }),
  streamController.getStreams
);

router.get(
  '/:streamId',
  validateRequest({ params: streamSchemas.params }),
  streamController.getStreamById
);

// Protected routes
router.post(
  '/',
  authMiddleware,
  validateRequest({ body: streamSchemas.create }),
  streamController.createStream
);

router.put(
  '/:streamId',
  authMiddleware,
  validateRequest({ 
    params: streamSchemas.params,
    body: streamSchemas.update 
  }),
  streamController.updateStream
);

router.put(
  '/:streamId/start',
  authMiddleware,
  validateRequest({ params: streamSchemas.params }),
  streamController.startStream
);

router.put(
  '/:streamId/end',
  authMiddleware,
  validateRequest({ params: streamSchemas.params }),
  streamController.endStream
);

router.delete(
  '/:streamId',
  authMiddleware,
  validateRequest({ params: streamSchemas.params }),
  streamController.deleteStream
);

router.get(
  '/my/streams',
  authMiddleware,
  validateRequest({ query: streamSchemas.query }),
  streamController.getMyStreams
);

export default router;
