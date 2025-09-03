import { Router } from 'express';
import Joi from 'joi';
import { ChatController } from '../controllers/chatController';
import { authMiddleware } from '../middleware';
import { validateRequest } from '../middleware/validation/validationMiddleware';
import { chatSchemas } from '../utils/validation/schemas';

const router = Router();
const chatController = new ChatController();

/**
 * @swagger
 * components:
 *   schemas:
 *     Message:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         content:
 *           type: string
 *         type:
 *           type: string
 *           enum: [text, image, file, system]
 *         status:
 *           type: string
 *           enum: [sent, delivered, read, failed]
 *         isEdited:
 *           type: boolean
 *         editedAt:
 *           type: string
 *           format: date-time
 *         isDeleted:
 *           type: boolean
 *         deletedAt:
 *           type: string
 *           format: date-time
 *         metadata:
 *           type: object
 *           properties:
 *             fileName:
 *               type: string
 *             fileSize:
 *               type: integer
 *             fileType:
 *               type: string
 *             imageUrl:
 *               type: string
 *             thumbnailUrl:
 *               type: string
 *             replyTo:
 *               type: string
 *               format: uuid
 *         sender:
 *           $ref: '#/components/schemas/User'
 *         receiver:
 *           $ref: '#/components/schemas/User'
 *         conversation:
 *           $ref: '#/components/schemas/Conversation'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     Conversation:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         user1:
 *           $ref: '#/components/schemas/User'
 *         user2:
 *           $ref: '#/components/schemas/User'
 *         isActive:
 *           type: boolean
 *         lastMessageAt:
 *           type: string
 *           format: date-time
 *         user1Settings:
 *           type: object
 *         user2Settings:
 *           type: object
 *         messages:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Message'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     MessagesResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             messages:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Message'
 *             total:
 *               type: integer
 *             page:
 *               type: integer
 *             limit:
 *               type: integer
 *             totalPages:
 *               type: integer
 */

// All chat routes are protected
router.post(
  '/messages',
  authMiddleware,
  validateRequest({ body: chatSchemas.sendMessage }),
  chatController.sendMessage
);

router.get(
  '/conversations',
  authMiddleware,
  validateRequest({ query: chatSchemas.conversationQuery }),
  chatController.getConversations
);

router.get(
  '/conversations/:conversationId/messages',
  authMiddleware,
  validateRequest({ 
    params: chatSchemas.params,
    query: chatSchemas.messagesQuery 
  }),
  chatController.getConversationMessages
);

router.put(
  '/conversations/:conversationId/read',
  authMiddleware,
  validateRequest({ params: chatSchemas.params }),
  chatController.markMessagesAsRead
);

router.delete(
  '/messages/:messageId',
  authMiddleware,
  validateRequest({ params: Joi.object({ messageId: Joi.string().uuid().required() }) }),
  chatController.deleteMessage
);

export default router;
