import { Router } from 'express';
import { CommentController } from '../controllers/commentController';
import { authMiddleware } from '../middleware';
import { validateRequest } from '../middleware/validation/validationMiddleware';
import { commentSchemas } from '../utils/validation/schemas';

const router = Router();
const commentController = new CommentController();

/**
 * @swagger
 * components:
 *   schemas:
 *     Comment:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         message:
 *           type: string
 *         type:
 *           type: string
 *           enum: [comment, like, share, reply]
 *         likeCount:
 *           type: integer
 *         replyCount:
 *           type: integer
 *         isPinned:
 *           type: boolean
 *         isDeleted:
 *           type: boolean
 *         deletedAt:
 *           type: string
 *           format: date-time
 *         metadata:
 *           type: object
 *           properties:
 *             timestamp:
 *               type: number
 *             color:
 *               type: string
 *             badges:
 *               type: array
 *               items:
 *                 type: string
 *         user:
 *           $ref: '#/components/schemas/User'
 *         parentComment:
 *           $ref: '#/components/schemas/Comment'
 *         replies:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Comment'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     CommentsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             comments:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Comment'
 *             pagination:
 *               type: object
 *               properties:
 *                 page:
 *                   type: integer
 *                 limit:
 *                   type: integer
 *                 total:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 */

// Public routes
router.get(
  '/:streamId/comments',
  validateRequest({ 
    params: commentSchemas.params,
    query: commentSchemas.query 
  }),
  commentController.getComments
);

// Protected routes
router.post(
  '/:streamId/comments',
  authMiddleware,
  validateRequest({ 
    params: commentSchemas.params,
    body: commentSchemas.create 
  }),
  commentController.createComment
);

router.put(
  '/:streamId/comments/:commentId',
  authMiddleware,
  validateRequest({ 
    params: commentSchemas.paramsWithCommentId,
    body: commentSchemas.create 
  }),
  commentController.updateComment
);

router.delete(
  '/:streamId/comments/:commentId',
  authMiddleware,
  validateRequest({ params: commentSchemas.paramsWithCommentId }),
  commentController.deleteComment
);

router.post(
  '/:streamId/comments/:commentId/like',
  authMiddleware,
  validateRequest({ params: commentSchemas.paramsWithCommentId }),
  commentController.toggleCommentLike
);

export default router;
