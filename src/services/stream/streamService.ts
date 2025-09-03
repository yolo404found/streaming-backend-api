import { AppDataSource } from '../../config/database';
import { Stream, StreamStatus, StreamCategory, User } from '../../models/entities';
import { CustomError } from '../../middleware';
import { v4 as uuidv4 } from 'uuid';

export interface CreateStreamRequest {
  title: string;
  description?: string;
  category: StreamCategory;
  tags?: string[];
  scheduledStartTime?: Date;
  settings?: {
    isPublic: boolean;
    allowComments: boolean;
    allowChat: boolean;
    recordStream: boolean;
    quality: '720p' | '1080p' | '4k';
    bitrate: number;
  };
}

export interface UpdateStreamRequest {
  title?: string;
  description?: string;
  category?: StreamCategory;
  tags?: string[];
  scheduledStartTime?: Date;
  settings?: {
    isPublic?: boolean;
    allowComments?: boolean;
    allowChat?: boolean;
    recordStream?: boolean;
    quality?: '720p' | '1080p' | '4k';
    bitrate?: number;
  };
}

export interface StreamQueryOptions {
  page: number;
  limit: number;
  category?: StreamCategory;
  status?: StreamStatus;
  search?: string;
  sortBy: 'createdAt' | 'viewerCount' | 'likeCount' | 'scheduledStartTime';
  sortOrder: 'asc' | 'desc';
}

export class StreamService {
  private static instance: StreamService;
  private streamRepository = AppDataSource.getRepository(Stream);
  private userRepository = AppDataSource.getRepository(User);

  private constructor() {}

  public static getInstance(): StreamService {
    if (!StreamService.instance) {
      StreamService.instance = new StreamService();
    }
    return StreamService.instance;
  }

  /**
   * Create a new stream
   */
  public async createStream(userId: string, streamData: CreateStreamRequest): Promise<Stream> {
    try {
      // Generate unique stream key and channel name
      const streamKey = uuidv4();
      const channelName = `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const stream = this.streamRepository.create({
        ...streamData,
        streamKey,
        channelName,
        streamerId: userId,
        scheduledStartTime: streamData.scheduledStartTime || null,
        settings: {
          isPublic: true,
          allowComments: true,
          allowChat: true,
          recordStream: false,
          quality: '1080p',
          bitrate: 3000,
          ...streamData.settings,
        },
      });

      return await this.streamRepository.save(stream);
    } catch (error) {
      throw new CustomError('Failed to create stream', 500);
    }
  }

  /**
   * Get streams with pagination and filtering
   */
  public async getStreams(options: StreamQueryOptions): Promise<{
    streams: Stream[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryBuilder = this.streamRepository
        .createQueryBuilder('stream')
        .leftJoinAndSelect('stream.streamer', 'streamer')
        .where('stream.status != :cancelled', { cancelled: StreamStatus.CANCELLED });

      // Apply filters
      if (options.category) {
        queryBuilder.andWhere('stream.category = :category', { category: options.category });
      }

      if (options.status) {
        queryBuilder.andWhere('stream.status = :status', { status: options.status });
      }

      if (options.search) {
        queryBuilder.andWhere(
          '(stream.title ILIKE :search OR stream.description ILIKE :search)',
          { search: `%${options.search}%` }
        );
      }

      // Apply sorting
      const sortField = options.sortBy === 'scheduledStartTime' ? 'stream.scheduledStartTime' : `stream.${options.sortBy}`;
      queryBuilder.orderBy(sortField, options.sortOrder.toUpperCase() as 'ASC' | 'DESC');

      // Apply pagination
      const skip = (options.page - 1) * options.limit;
      queryBuilder.skip(skip).take(options.limit);

      const [streams, total] = await queryBuilder.getManyAndCount();

      return {
        streams,
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.ceil(total / options.limit),
      };
    } catch (error) {
      throw new CustomError('Failed to fetch streams', 500);
    }
  }

  /**
   * Get stream by ID
   */
  public async getStreamById(streamId: string): Promise<Stream> {
    try {
      const stream = await this.streamRepository.findOne({
        where: { id: streamId },
        relations: ['streamer'],
      });

      if (!stream) {
        throw new CustomError('Stream not found', 404);
      }

      return stream;
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to fetch stream', 500);
    }
  }

  /**
   * Update stream
   */
  public async updateStream(
    streamId: string,
    userId: string,
    updateData: UpdateStreamRequest
  ): Promise<Stream> {
    try {
      const stream = await this.getStreamById(streamId);

      // Check if user owns the stream
      if (stream.streamerId !== userId) {
        throw new CustomError('Unauthorized to update this stream', 403);
      }

      // Don't allow updating if stream is live
      if (stream.status === StreamStatus.LIVE) {
        throw new CustomError('Cannot update live stream', 400);
      }

      Object.assign(stream, updateData);
      return await this.streamRepository.save(stream);
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to update stream', 500);
    }
  }

  /**
   * Start stream
   */
  public async startStream(streamId: string, userId: string): Promise<Stream> {
    try {
      const stream = await this.getStreamById(streamId);

      // Check if user owns the stream
      if (stream.streamerId !== userId) {
        throw new CustomError('Unauthorized to start this stream', 403);
      }

      // Check if stream can be started
      if (stream.status !== StreamStatus.SCHEDULED) {
        throw new CustomError('Stream cannot be started in current status', 400);
      }

      stream.status = StreamStatus.LIVE;
      stream.actualStartTime = new Date();

      return await this.streamRepository.save(stream);
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to start stream', 500);
    }
  }

  /**
   * End stream
   */
  public async endStream(streamId: string, userId: string): Promise<Stream> {
    try {
      const stream = await this.getStreamById(streamId);

      // Check if user owns the stream
      if (stream.streamerId !== userId) {
        throw new CustomError('Unauthorized to end this stream', 403);
      }

      // Check if stream can be ended
      if (stream.status !== StreamStatus.LIVE) {
        throw new CustomError('Stream is not currently live', 400);
      }

      stream.status = StreamStatus.ENDED;
      stream.endTime = new Date();

      // Calculate duration
      if (stream.actualStartTime) {
        stream.duration = Math.floor(
          (stream.endTime.getTime() - stream.actualStartTime.getTime()) / 1000
        );
      }

      return await this.streamRepository.save(stream);
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to end stream', 500);
    }
  }

  /**
   * Delete stream
   */
  public async deleteStream(streamId: string, userId: string): Promise<void> {
    try {
      const stream = await this.getStreamById(streamId);

      // Check if user owns the stream
      if (stream.streamerId !== userId) {
        throw new CustomError('Unauthorized to delete this stream', 403);
      }

      // Don't allow deleting live streams
      if (stream.status === StreamStatus.LIVE) {
        throw new CustomError('Cannot delete live stream', 400);
      }

      await this.streamRepository.remove(stream);
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to delete stream', 500);
    }
  }

  /**
   * Update viewer count
   */
  public async updateViewerCount(streamId: string, viewerCount: number): Promise<void> {
    try {
      await this.streamRepository.update(streamId, { viewerCount });
    } catch (error) {
      throw new CustomError('Failed to update viewer count', 500);
    }
  }

  /**
   * Increment like count
   */
  public async incrementLikeCount(streamId: string): Promise<void> {
    try {
      await this.streamRepository.increment({ id: streamId }, 'likeCount', 1);
    } catch (error) {
      throw new CustomError('Failed to increment like count', 500);
    }
  }

  /**
   * Get user's streams
   */
  public async getUserStreams(
    userId: string,
    options: { page: number; limit: number; status?: StreamStatus }
  ): Promise<{
    streams: Stream[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryBuilder = this.streamRepository
        .createQueryBuilder('stream')
        .where('stream.streamerId = :userId', { userId });

      if (options.status) {
        queryBuilder.andWhere('stream.status = :status', { status: options.status });
      }

      queryBuilder.orderBy('stream.createdAt', 'DESC');

      const skip = (options.page - 1) * options.limit;
      queryBuilder.skip(skip).take(options.limit);

      const [streams, total] = await queryBuilder.getManyAndCount();

      return {
        streams,
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.ceil(total / options.limit),
      };
    } catch (error) {
      throw new CustomError('Failed to fetch user streams', 500);
    }
  }
}
