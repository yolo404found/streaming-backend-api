import { Request, Response } from 'express';
import { AuthenticatedRequest, asyncHandler } from '../middleware';
import { ChatService } from '../services/chat/chatService';

export class ChatController {
  private chatService = ChatService.getInstance();

  /**
   * @swagger
   * /api/chat/messages:
   *   post:
   *     summary: Send a message
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - receiverId
   *               - content
   *             properties:
   *               receiverId:
   *                 type: string
   *                 format: uuid
   *               content:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 2000
   *               type:
   *                 type: string
   *                 enum: [text, image, file, system]
   *                 default: text
   *               metadata:
   *                 type: object
   *                 properties:
   *                   fileName:
   *                     type: string
   *                   fileSize:
   *                     type: integer
   *                   fileType:
   *                     type: string
   *                   imageUrl:
   *                     type: string
   *                     format: uri
   *                   thumbnailUrl:
   *                     type: string
   *                     format: uri
   *                   replyTo:
   *                     type: string
   *                     format: uuid
   *     responses:
   *       201:
   *         description: Message sent successfully
   *       400:
   *         description: Validation error
   *       401:
   *         description: Unauthorized
   *       404:
   *         description: Receiver not found
   */
  public sendMessage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const senderId = req.user!.id;
    const messageData = req.body;

    const message = await this.chatService.sendMessage(senderId, messageData);

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { message },
    });
  });

  /**
   * @swagger
   * /api/chat/conversations:
   *   get:
   *     summary: Get user conversations
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 20
   *     responses:
   *       200:
   *         description: Conversations retrieved successfully
   *       401:
   *         description: Unauthorized
   */
  public getConversations = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const { page = 1, limit = 20 } = req.query;

    const options = {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
    };

    const result = await this.chatService.getUserConversations(userId, options);

    res.json({
      success: true,
      message: 'Conversations retrieved successfully',
      data: result,
    });
  });

  /**
   * @swagger
   * /api/chat/conversations/{conversationId}/messages:
   *   get:
   *     summary: Get conversation messages
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: conversationId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 20
   *       - in: query
   *         name: before
   *         schema:
   *           type: string
   *           format: date-time
   *       - in: query
   *         name: after
   *         schema:
   *           type: string
   *           format: date-time
   *     responses:
   *       200:
   *         description: Messages retrieved successfully
   *       401:
   *         description: Unauthorized
   *       404:
   *         description: Conversation not found or access denied
   */
  public getConversationMessages = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { conversationId } = req.params;
    const userId = req.user!.id;
    const { page = 1, limit = 20, before, after } = req.query;

    const options = {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
      before: before ? new Date(before as string) : undefined,
      after: after ? new Date(after as string) : undefined,
    };

    const result = await this.chatService.getConversationMessages(conversationId, userId, options);

    res.json({
      success: true,
      message: 'Messages retrieved successfully',
      data: result,
    });
  });

  /**
   * @swagger
   * /api/chat/conversations/{conversationId}/read:
   *   put:
   *     summary: Mark messages as read
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: conversationId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Messages marked as read successfully
   *       401:
   *         description: Unauthorized
   *       404:
   *         description: Conversation not found or access denied
   */
  public markMessagesAsRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { conversationId } = req.params;
    const userId = req.user!.id;

    await this.chatService.markMessagesAsRead(conversationId, userId);

    res.json({
      success: true,
      message: 'Messages marked as read successfully',
    });
  });

  /**
   * @swagger
   * /api/chat/messages/{messageId}:
   *   delete:
   *     summary: Delete a message
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: messageId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Message deleted successfully
   *       401:
   *         description: Unauthorized
   *       404:
   *         description: Message not found or access denied
   */
  public deleteMessage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { messageId } = req.params;
    const userId = req.user!.id;

    await this.chatService.deleteMessage(messageId, userId);

    res.json({
      success: true,
      message: 'Message deleted successfully',
    });
  });
}
