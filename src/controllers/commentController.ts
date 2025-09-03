import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Comment, CommentType } from '../models/entities';
import { AuthenticatedRequest, asyncHandler, CustomError } from '../middleware';

export class CommentController {
  private commentRepository = AppDataSource.getRepository(Comment);

  /**
   * @swagger
   * /api/streams/{streamId}/comments:
   *   get:
   *     summary: Get comments for a stream
   *     tags: [Comments]
   *     parameters:
   *       - in: path
   *         name: streamId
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
   *         name: type
   *         schema:
   *           type: string
   *           enum: [comment, like, share, reply]
   *       - in: query
   *         name: includeReplies
   *         schema:
   *           type: boolean
   *           default: true
   *     responses:
   *       200:
   *         description: Comments retrieved successfully
   *       404:
   *         description: Stream not found
   */
  public getComments = asyncHandler(async (req: Request, res: Response) => {
    const { streamId } = req.params;
    const {
      page = 1,
      limit = 20,
      type,
      includeReplies = true,
    } = req.query;

    const queryBuilder = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .leftJoinAndSelect('comment.replies', 'replies')
      .leftJoinAndSelect('replies.user', 'replyUser')
      .where('comment.streamId = :streamId', { streamId })
      .andWhere('comment.isDeleted = :isDeleted', { isDeleted: false })
      .andWhere('comment.parentCommentId IS NULL') // Only top-level comments
      .orderBy('comment.createdAt', 'ASC');

    // Apply type filter
    if (type) {
      queryBuilder.andWhere('comment.type = :type', { type });
    }

    // Apply pagination
    const skip = (parseInt(page as string, 10) - 1) * parseInt(limit as string, 10);
    queryBuilder.skip(skip).take(parseInt(limit as string, 10));

    const [comments, total] = await queryBuilder.getManyAndCount();

    res.json({
      success: true,
      message: 'Comments retrieved successfully',
      data: {
        comments,
        pagination: {
          page: parseInt(page as string, 10),
          limit: parseInt(limit as string, 10),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string, 10)),
        },
      },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}/comments:
   *   post:
   *     summary: Create a new comment
   *     tags: [Comments]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - message
   *             properties:
   *               message:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 1000
   *               type:
   *                 type: string
   *                 enum: [comment, like, share, reply]
   *                 default: comment
   *               parentCommentId:
   *                 type: string
   *                 format: uuid
   *               metadata:
   *                 type: object
   *                 properties:
   *                   timestamp:
   *                     type: number
   *                   color:
   *                     type: string
   *                     pattern: '^#[0-9A-F]{6}$'
   *                   badges:
   *                     type: array
   *                     items:
   *                       type: string
   *     responses:
   *       201:
   *         description: Comment created successfully
   *       400:
   *         description: Validation error
   *       401:
   *         description: Unauthorized
   *       404:
   *         description: Stream not found
   */
  public createComment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId } = req.params;
    const userId = req.user!.id;
    const { message, type = CommentType.COMMENT, parentCommentId, metadata } = req.body;

    // Verify stream exists
    const streamRepository = AppDataSource.getRepository('Stream');
    const stream = await streamRepository.findOne({ where: { id: streamId } });
    if (!stream) {
      throw new CustomError('Stream not found', 404);
    }

    // If it's a reply, verify parent comment exists
    if (parentCommentId) {
      const parentComment = await this.commentRepository.findOne({
        where: { id: parentCommentId, streamId },
      });
      if (!parentComment) {
        throw new CustomError('Parent comment not found', 404);
      }
    }

    // Create comment
    const comment = this.commentRepository.create({
      message,
      type,
      parentCommentId,
      metadata: metadata || {},
      streamId,
      userId,
    });

    const savedComment = await this.commentRepository.save(comment);

    // Increment reply count if it's a reply
    if (parentCommentId) {
      await this.commentRepository.increment(
        { id: parentCommentId },
        'replyCount',
        1
      );
    }

    // Load relations for response
    const commentWithRelations = await this.commentRepository.findOne({
      where: { id: savedComment.id },
      relations: ['user', 'parentComment', 'replies'],
    });

    res.status(201).json({
      success: true,
      message: 'Comment created successfully',
      data: { comment: commentWithRelations },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}/comments/{commentId}:
   *   put:
   *     summary: Update a comment
   *     tags: [Comments]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: path
   *         name: commentId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               message:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 1000
   *               metadata:
   *                 type: object
   *                 properties:
   *                   timestamp:
   *                     type: number
   *                   color:
   *                     type: string
   *                     pattern: '^#[0-9A-F]{6}$'
   *                   badges:
   *                     type: array
   *                     items:
   *                       type: string
   *     responses:
   *       200:
   *         description: Comment updated successfully
   *       400:
   *         description: Validation error
   *       401:
   *         description: Unauthorized
   *       403:
   *         description: Forbidden - not comment owner
   *       404:
   *         description: Comment not found
   */
  public updateComment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId, commentId } = req.params;
    const userId = req.user!.id;
    const { message, metadata } = req.body;

    const comment = await this.commentRepository.findOne({
      where: { id: commentId, streamId, userId },
    });

    if (!comment) {
      throw new CustomError('Comment not found or access denied', 404);
    }

    if (comment.isDeleted) {
      throw new CustomError('Cannot update deleted comment', 400);
    }

    // Update comment
    if (message !== undefined) comment.message = message;
    if (metadata !== undefined) comment.metadata = { ...comment.metadata, ...metadata };

    comment.isEdited = true;
    comment.editedAt = new Date();

    const updatedComment = await this.commentRepository.save(comment);

    // Load relations for response
    const commentWithRelations = await this.commentRepository.findOne({
      where: { id: updatedComment.id },
      relations: ['user', 'parentComment', 'replies'],
    });

    res.json({
      success: true,
      message: 'Comment updated successfully',
      data: { comment: commentWithRelations },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}/comments/{commentId}:
   *   delete:
   *     summary: Delete a comment
   *     tags: [Comments]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: path
   *         name: commentId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Comment deleted successfully
   *       401:
   *         description: Unauthorized
   *       403:
   *         description: Forbidden - not comment owner
   *       404:
   *         description: Comment not found
   */
  public deleteComment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId, commentId } = req.params;
    const userId = req.user!.id;

    const comment = await this.commentRepository.findOne({
      where: { id: commentId, streamId, userId },
    });

    if (!comment) {
      throw new CustomError('Comment not found or access denied', 404);
    }

    if (comment.isDeleted) {
      throw new CustomError('Comment already deleted', 400);
    }

    // Soft delete comment
    comment.isDeleted = true;
    comment.deletedAt = new Date();
    await this.commentRepository.save(comment);

    // Decrement reply count if it's a reply
    if (comment.parentCommentId) {
      await this.commentRepository.decrement(
        { id: comment.parentCommentId },
        'replyCount',
        1
      );
    }

    res.json({
      success: true,
      message: 'Comment deleted successfully',
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}/comments/{commentId}/like:
   *   post:
   *     summary: Like/unlike a comment
   *     tags: [Comments]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: path
   *         name: commentId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Comment like status updated successfully
   *       401:
   *         description: Unauthorized
   *       404:
   *         description: Comment not found
   */
  public toggleCommentLike = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId, commentId } = req.params;
    const userId = req.user!.id;

    const comment = await this.commentRepository.findOne({
      where: { id: commentId, streamId },
    });

    if (!comment) {
      throw new CustomError('Comment not found', 404);
    }

    if (comment.isDeleted) {
      throw new CustomError('Cannot like deleted comment', 400);
    }

    // For now, just increment like count
    // In a real implementation, you'd want to track individual likes
    await this.commentRepository.increment({ id: commentId }, 'likeCount', 1);

    const updatedComment = await this.commentRepository.findOne({
      where: { id: commentId },
      relations: ['user'],
    });

    res.json({
      success: true,
      message: 'Comment liked successfully',
      data: { comment: updatedComment },
    });
  });
}
