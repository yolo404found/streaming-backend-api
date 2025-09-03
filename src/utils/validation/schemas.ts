import Joi from 'joi';
import { UserRole, StreamStatus, StreamCategory, CommentType, MessageType } from '../../models/entities';

export const authSchemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    username: Joi.string().alphanum().min(3).max(30).required(),
    displayName: Joi.string().min(1).max(100).required(),
    password: Joi.string().min(8).max(128).required(),
    bio: Joi.string().max(500).allow(''),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  updateProfile: Joi.object({
    displayName: Joi.string().min(1).max(100),
    bio: Joi.string().max(500).allow(''),
    avatarUrl: Joi.string().uri().allow(''),
    coverImageUrl: Joi.string().uri().allow(''),
    socialLinks: Joi.array().items(
      Joi.object({
        platform: Joi.string().required(),
        url: Joi.string().uri().required(),
      })
    ),
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).max(128).required(),
  }),
};

export const streamSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(1000).allow(''),
    category: Joi.string().valid(...Object.values(StreamCategory)).required(),
    tags: Joi.array().items(Joi.string().max(50)).max(10),
    scheduledStartTime: Joi.date().iso().greater('now').allow(null, ''),
    settings: Joi.object({
      isPublic: Joi.boolean().default(true),
      allowComments: Joi.boolean().default(true),
      allowChat: Joi.boolean().default(true),
      recordStream: Joi.boolean().default(false),
      quality: Joi.string().valid('720p', '1080p', '4k').default('1080p'),
      bitrate: Joi.number().integer().min(1000).max(10000).default(3000),
    }),
  }),

  update: Joi.object({
    title: Joi.string().min(1).max(200),
    description: Joi.string().max(1000).allow(''),
    category: Joi.string().valid(...Object.values(StreamCategory)),
    tags: Joi.array().items(Joi.string().max(50)).max(10),
    scheduledStartTime: Joi.date().iso().greater('now').allow(null, ''),
    settings: Joi.object({
      isPublic: Joi.boolean(),
      allowComments: Joi.boolean(),
      allowChat: Joi.boolean(),
      recordStream: Joi.boolean(),
      quality: Joi.string().valid('720p', '1080p', '4k'),
      bitrate: Joi.number().integer().min(1000).max(10000),
    }),
  }),

  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    category: Joi.string().valid(...Object.values(StreamCategory)),
    status: Joi.string().valid(...Object.values(StreamStatus)),
    search: Joi.string().max(100),
    sortBy: Joi.string().valid('createdAt', 'viewerCount', 'likeCount', 'scheduledStartTime').default('createdAt'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),

  params: Joi.object({
    streamId: Joi.string().uuid().required(),
  }),
};

export const commentSchemas = {
  create: Joi.object({
    message: Joi.string().min(1).max(1000).required(),
    type: Joi.string().valid(...Object.values(CommentType)).default(CommentType.COMMENT),
    parentCommentId: Joi.string().uuid().allow(null),
    metadata: Joi.object({
      timestamp: Joi.number().min(0),
      color: Joi.string().pattern(/^#[0-9A-F]{6}$/i),
      badges: Joi.array().items(Joi.string()),
    }),
  }),

  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    type: Joi.string().valid(...Object.values(CommentType)),
    includeReplies: Joi.boolean().default(true),
  }),

  // For routes that only need streamId (GET and POST /streams/:streamId/comments)
  params: Joi.object({
    streamId: Joi.string().uuid().required(),
  }),

  // For routes that need both streamId and commentId (PUT, DELETE, LIKE)
  paramsWithCommentId: Joi.object({
    streamId: Joi.string().uuid().required(),
    commentId: Joi.string().uuid().required(),
  }),
};

export const chatSchemas = {
  sendMessage: Joi.object({
    receiverId: Joi.string().uuid().required(),
    content: Joi.string().min(1).max(2000).required(),
    type: Joi.string().valid(...Object.values(MessageType)).default(MessageType.TEXT),
    metadata: Joi.object({
      fileName: Joi.string().max(255),
      fileSize: Joi.number().integer().min(0),
      fileType: Joi.string().max(100),
      imageUrl: Joi.string().uri(),
      thumbnailUrl: Joi.string().uri(),
      replyTo: Joi.string().uuid(),
    }),
  }),

  conversationQuery: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),

  messagesQuery: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    before: Joi.date().iso(),
    after: Joi.date().iso(),
  }),

  params: Joi.object({
    conversationId: Joi.string().uuid().required(),
    messageId: Joi.string().uuid().required(),
  }),
};

export const agoraSchemas = {
  generateToken: Joi.object({
    channelName: Joi.string().min(1).max(64).required(),
    uid: Joi.string().min(1).max(255).required(),
    role: Joi.string().valid('publisher', 'subscriber').default('subscriber'),
    expirationTime: Joi.number().integer().min(1).max(86400).default(3600), // 1 hour max
  }),
};
