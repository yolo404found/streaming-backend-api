import { AppDataSource } from '../../config/database';
import { Message, MessageType, MessageStatus, Conversation, User } from '../../models/entities';
import { CustomError } from '../../middleware';

export interface SendMessageRequest {
  receiverId: string;
  content: string;
  type: MessageType;
  metadata?: {
    fileName?: string;
    fileSize?: number;
    fileType?: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    replyTo?: string;
  };
}

export interface MessageQueryOptions {
  page: number;
  limit: number;
  before?: Date;
  after?: Date;
}

export class ChatService {
  private static instance: ChatService;
  private messageRepository = AppDataSource.getRepository(Message);
  private conversationRepository = AppDataSource.getRepository(Conversation);
  private userRepository = AppDataSource.getRepository(User);

  private constructor() {}

  public static getInstance(): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService();
    }
    return ChatService.instance;
  }

  /**
   * Send a message
   */
  public async sendMessage(senderId: string, messageData: SendMessageRequest): Promise<Message> {
    try {
      const { receiverId, content, type, metadata } = messageData;

      // Check if receiver exists
      const receiver = await this.userRepository.findOne({
        where: { id: receiverId },
      });

      if (!receiver) {
        throw new CustomError('Receiver not found', 404);
      }

      // Check if receiver is not blocked
      if (receiver.status !== 'active') {
        throw new CustomError('Cannot send message to inactive user', 400);
      }

      // Find or create conversation
      let conversation = await this.findConversation(senderId, receiverId);
      
      if (!conversation) {
        conversation = await this.createConversation(senderId, receiverId);
      }

      // Create message
      const message = this.messageRepository.create({
        content,
        type,
        metadata,
        conversationId: conversation.id,
        senderId,
        receiverId,
        status: MessageStatus.SENT,
      });

      const savedMessage = await this.messageRepository.save(message);

      // Update conversation last message time
      conversation.lastMessageAt = new Date();
      await this.conversationRepository.save(conversation);

      // Load relations for response
      return await this.messageRepository.findOne({
        where: { id: savedMessage.id },
        relations: ['sender', 'receiver', 'conversation'],
      }) as Message;
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to send message', 500);
    }
  }

  /**
   * Get user conversations
   */
  public async getUserConversations(
    userId: string,
    options: { page: number; limit: number }
  ): Promise<{
    conversations: Conversation[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryBuilder = this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.user1', 'user1')
        .leftJoinAndSelect('conversation.user2', 'user2')
        .leftJoinAndSelect('conversation.messages', 'lastMessage')
        .where('(conversation.user1Id = :userId OR conversation.user2Id = :userId)', { userId })
        .andWhere('conversation.isActive = :isActive', { isActive: true })
        .orderBy('conversation.lastMessageAt', 'DESC');

      const skip = (options.page - 1) * options.limit;
      queryBuilder.skip(skip).take(options.limit);

      const [conversations, total] = await queryBuilder.getManyAndCount();

      return {
        conversations,
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.ceil(total / options.limit),
      };
    } catch (error) {
      throw new CustomError('Failed to fetch conversations', 500);
    }
  }

  /**
   * Get conversation messages
   */
  public async getConversationMessages(
    conversationId: string,
    userId: string,
    options: MessageQueryOptions
  ): Promise<{
    messages: Message[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      // Verify user has access to conversation
      const conversation = await this.conversationRepository.findOne({
        where: [
          { id: conversationId, user1Id: userId },
          { id: conversationId, user2Id: userId },
        ],
      });

      if (!conversation) {
        throw new CustomError('Conversation not found or access denied', 404);
      }

      const queryBuilder = this.messageRepository
        .createQueryBuilder('message')
        .leftJoinAndSelect('message.sender', 'sender')
        .leftJoinAndSelect('message.receiver', 'receiver')
        .where('message.conversationId = :conversationId', { conversationId })
        .andWhere('message.isDeleted = :isDeleted', { isDeleted: false })
        .orderBy('message.createdAt', 'DESC');

      // Apply date filters
      if (options.before) {
        queryBuilder.andWhere('message.createdAt < :before', { before: options.before });
      }

      if (options.after) {
        queryBuilder.andWhere('message.createdAt > :after', { after: options.after });
      }

      const skip = (options.page - 1) * options.limit;
      queryBuilder.skip(skip).take(options.limit);

      const [messages, total] = await queryBuilder.getManyAndCount();

      return {
        messages: messages.reverse(), // Return in chronological order
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.ceil(total / options.limit),
      };
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to fetch messages', 500);
    }
  }

  /**
   * Mark messages as read
   */
  public async markMessagesAsRead(conversationId: string, userId: string): Promise<void> {
    try {
      // Verify user has access to conversation
      const conversation = await this.conversationRepository.findOne({
        where: [
          { id: conversationId, user1Id: userId },
          { id: conversationId, user2Id: userId },
        ],
      });

      if (!conversation) {
        throw new CustomError('Conversation not found or access denied', 404);
      }

      // Update message status to read
      await this.messageRepository.update(
        {
          conversationId,
          receiverId: userId,
          status: MessageStatus.DELIVERED,
        },
        { status: MessageStatus.READ }
      );

      // Update conversation settings
      const isUser1 = conversation.user1Id === userId;
      const settingsKey = isUser1 ? 'user1Settings' : 'user2Settings';
      
      const currentSettings = conversation[settingsKey] || {};
      currentSettings.lastReadAt = new Date();
      
      await this.conversationRepository.update(conversationId, {
        [settingsKey]: currentSettings,
      });
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to mark messages as read', 500);
    }
  }

  /**
   * Delete message
   */
  public async deleteMessage(messageId: string, userId: string): Promise<void> {
    try {
      const message = await this.messageRepository.findOne({
        where: { id: messageId, senderId: userId },
      });

      if (!message) {
        throw new CustomError('Message not found or access denied', 404);
      }

      message.isDeleted = true;
      message.deletedAt = new Date();
      await this.messageRepository.save(message);
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to delete message', 500);
    }
  }

  /**
   * Find conversation between two users
   */
  private async findConversation(user1Id: string, user2Id: string): Promise<Conversation | null> {
    return await this.conversationRepository.findOne({
      where: [
        { user1Id, user2Id, isActive: true },
        { user1Id: user2Id, user2Id: user1Id, isActive: true },
      ],
    });
  }

  /**
   * Create conversation between two users
   */
  private async createConversation(user1Id: string, user2Id: string): Promise<Conversation> {
    const conversation = this.conversationRepository.create({
      user1Id,
      user2Id,
      isActive: true,
      user1Settings: {
        isMuted: false,
        isArchived: false,
        isBlocked: false,
        lastReadAt: new Date(),
      },
      user2Settings: {
        isMuted: false,
        isArchived: false,
        isBlocked: false,
        lastReadAt: new Date(),
      },
    });

    return await this.conversationRepository.save(conversation);
  }
}
