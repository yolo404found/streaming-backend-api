import { Request, Response } from 'express';
import { AuthenticatedRequest, asyncHandler } from '../middleware';
import { StreamService } from '../services/stream/streamService';
import { StreamCategory, StreamStatus } from '../models/entities';

export class StreamController {
  private streamService = StreamService.getInstance();

  /**
   * @swagger
   * /api/streams:
   *   post:
   *     summary: Create a new stream
   *     tags: [Streams]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - title
   *               - category
   *             properties:
   *               title:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 200
   *               description:
   *                 type: string
   *                 maxLength: 1000
   *               category:
   *                 type: string
   *                 enum: [gaming, music, sports, education, talk_show, cooking, art, technology, other]
   *               tags:
   *                 type: array
   *                 items:
   *                   type: string
   *                 maxItems: 10
   *               scheduledStartTime:
   *                 type: string
   *                 format: date-time
   *               settings:
   *                 type: object
   *                 properties:
   *                   isPublic:
   *                     type: boolean
   *                   allowComments:
   *                     type: boolean
   *                   allowChat:
   *                     type: boolean
   *                   recordStream:
   *                     type: boolean
   *                   quality:
   *                     type: string
   *                     enum: [720p, 1080p, 4k]
   *                   bitrate:
   *                     type: integer
   *                     minimum: 1000
   *                     maximum: 10000
   *     responses:
   *       201:
   *         description: Stream created successfully
   *       400:
   *         description: Validation error
   *       401:
   *         description: Unauthorized
   */
  public createStream = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const streamData = req.body;

    const stream = await this.streamService.createStream(userId, streamData);

    res.status(201).json({
      success: true,
      message: 'Stream created successfully',
      data: { stream },
    });
  });

  /**
   * @swagger
   * /api/streams:
   *   get:
   *     summary: Get streams with pagination and filtering
   *     tags: [Streams]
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
   *       - in: query
   *         name: category
   *         schema:
   *           type: string
   *           enum: [gaming, music, sports, education, talk_show, cooking, art, technology, other]
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [scheduled, live, ended, cancelled]
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *           maxLength: 100
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *           enum: [createdAt, viewerCount, likeCount, scheduledStartTime]
   *           default: createdAt
   *       - in: query
   *         name: sortOrder
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *     responses:
   *       200:
   *         description: Streams retrieved successfully
   */
  public getStreams = asyncHandler(async (req: Request, res: Response) => {
    const {
      page = 1,
      limit = 20,
      category,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const options = {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
      category: category as StreamCategory,
      status: status as StreamStatus,
      search: search as string,
      sortBy: sortBy as 'createdAt' | 'viewerCount' | 'likeCount' | 'scheduledStartTime',
      sortOrder: sortOrder as 'asc' | 'desc',
    };

    const result = await this.streamService.getStreams(options);

    res.json({
      success: true,
      message: 'Streams retrieved successfully',
      data: result,
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}:
   *   get:
   *     summary: Get stream by ID
   *     tags: [Streams]
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Stream retrieved successfully
   *       404:
   *         description: Stream not found
   */
  public getStreamById = asyncHandler(async (req: Request, res: Response) => {
    const { streamId } = req.params;

    const stream = await this.streamService.getStreamById(streamId);

    res.json({
      success: true,
      message: 'Stream retrieved successfully',
      data: { stream },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}:
   *   put:
   *     summary: Update stream
   *     tags: [Streams]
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
   *             properties:
   *               title:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 200
   *               description:
   *                 type: string
   *                 maxLength: 1000
   *               category:
   *                 type: string
   *                 enum: [gaming, music, sports, education, talk_show, cooking, art, technology, other]
   *               tags:
   *                 type: array
   *                 items:
   *                   type: string
   *                 maxItems: 10
   *               scheduledStartTime:
   *                 type: string
   *                 format: date-time
   *               settings:
   *                 type: object
   *                 properties:
   *                   isPublic:
   *                     type: boolean
   *                   allowComments:
   *                     type: boolean
   *                   allowChat:
   *                     type: boolean
   *                   recordStream:
   *                     type: boolean
   *                   quality:
   *                     type: string
   *                     enum: [720p, 1080p, 4k]
   *                   bitrate:
   *                     type: integer
   *                     minimum: 1000
   *                     maximum: 10000
   *     responses:
   *       200:
   *         description: Stream updated successfully
   *       400:
   *         description: Validation error or cannot update live stream
   *       401:
   *         description: Unauthorized
   *       403:
   *         description: Forbidden - not stream owner
   *       404:
   *         description: Stream not found
   */
  public updateStream = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId } = req.params;
    const userId = req.user!.id;
    const updateData = req.body;

    const stream = await this.streamService.updateStream(streamId, userId, updateData);

    res.json({
      success: true,
      message: 'Stream updated successfully',
      data: { stream },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}/start:
   *   put:
   *     summary: Start stream
   *     tags: [Streams]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Stream started successfully
   *       400:
   *         description: Stream cannot be started in current status
   *       401:
   *         description: Unauthorized
   *       403:
   *         description: Forbidden - not stream owner
   *       404:
   *         description: Stream not found
   */
  public startStream = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId } = req.params;
    const userId = req.user!.id;

    const stream = await this.streamService.startStream(streamId, userId);

    res.json({
      success: true,
      message: 'Stream started successfully',
      data: { stream },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}/end:
   *   put:
   *     summary: End stream
   *     tags: [Streams]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Stream ended successfully
   *       400:
   *         description: Stream is not currently live
   *       401:
   *         description: Unauthorized
   *       403:
   *         description: Forbidden - not stream owner
   *       404:
   *         description: Stream not found
   */
  public endStream = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId } = req.params;
    const userId = req.user!.id;

    const stream = await this.streamService.endStream(streamId, userId);

    res.json({
      success: true,
      message: 'Stream ended successfully',
      data: { stream },
    });
  });

  /**
   * @swagger
   * /api/streams/{streamId}:
   *   delete:
   *     summary: Delete stream
   *     tags: [Streams]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: streamId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Stream deleted successfully
   *       400:
   *         description: Cannot delete live stream
   *       401:
   *         description: Unauthorized
   *       403:
   *         description: Forbidden - not stream owner
   *       404:
   *         description: Stream not found
   */
  public deleteStream = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { streamId } = req.params;
    const userId = req.user!.id;

    await this.streamService.deleteStream(streamId, userId);

    res.json({
      success: true,
      message: 'Stream deleted successfully',
    });
  });

  /**
   * @swagger
   * /api/streams/my:
   *   get:
   *     summary: Get current user's streams
   *     tags: [Streams]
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
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [scheduled, live, ended, cancelled]
   *     responses:
   *       200:
   *         description: User streams retrieved successfully
   *       401:
   *         description: Unauthorized
   */
  public getMyStreams = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const { page = 1, limit = 20, status } = req.query;

    const options = {
      page: parseInt(page as string, 10),
      limit: parseInt(limit as string, 10),
      status: status as StreamStatus,
    };

    const result = await this.streamService.getUserStreams(userId, options);

    res.json({
      success: true,
      message: 'User streams retrieved successfully',
      data: result,
    });
  });
}
