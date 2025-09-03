import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../../config/database';
import { User } from '../../models/entities';
import { config } from '../../config';
import { CustomError } from '../../middleware';

interface AuthenticatedSocket extends Socket {
  user?: User;
}

interface SocketEvents {
  // Stream events
  'stream:join': (data: { streamId: string }) => void;
  'stream:leave': (data: { streamId: string }) => void;
  'stream:viewerCount': (data: { streamId: string; count: number }) => void;
  
  // Comment events
  'comment:new': (data: { streamId: string; comment: any }) => void;
  'comment:like': (data: { streamId: string; commentId: string; likeCount: number }) => void;
  
  // Chat events
  'chat:join': (data: { conversationId: string }) => void;
  'chat:leave': (data: { conversationId: string }) => void;
  'chat:newMessage': (data: { conversationId: string; message: any }) => void;
  'chat:typing': (data: { conversationId: string; isTyping: boolean }) => void;
  'chat:messageRead': (data: { conversationId: string; messageId: string }) => void;
  
  // System events
  'disconnect': () => void;
}

export function setupSocketHandlers(io: SocketIOServer): void {
  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      // Verify JWT token
      const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
      
      // Get user from database
      const userRepository = AppDataSource.getRepository(User);
      const user = await userRepository.findOne({
        where: { id: decoded.userId },
        select: [
          'id',
          'email',
          'username',
          'displayName',
          'avatarUrl',
          'role',
          'status',
        ],
      });

      if (!user || user.status !== 'active') {
        return next(new Error('Invalid or inactive user'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User ${socket.user?.username} connected with socket ${socket.id}`);

    // Stream events
    socket.on('stream:join', (data: { streamId: string }) => {
      if (!data.streamId) return;
      
      const roomName = `stream:${data.streamId}`;
      socket.join(roomName);
      console.log(`User ${socket.user?.username} joined stream room: ${roomName}`);
      
      // Notify others in the room
      socket.to(roomName).emit('stream:userJoined', {
        userId: socket.user?.id,
        username: socket.user?.username,
        displayName: socket.user?.displayName,
        avatarUrl: socket.user?.avatarUrl,
      });
    });

    socket.on('stream:leave', (data: { streamId: string }) => {
      if (!data.streamId) return;
      
      const roomName = `stream:${data.streamId}`;
      socket.leave(roomName);
      console.log(`User ${socket.user?.username} left stream room: ${roomName}`);
      
      // Notify others in the room
      socket.to(roomName).emit('stream:userLeft', {
        userId: socket.user?.id,
        username: socket.user?.username,
      });
    });

    socket.on('stream:viewerCount', (data: { streamId: string; count: number }) => {
      if (!data.streamId || typeof data.count !== 'number') return;
      
      const roomName = `stream:${data.streamId}`;
      socket.to(roomName).emit('stream:viewerCountUpdate', {
        streamId: data.streamId,
        count: data.count,
      });
    });

    // Comment events
    socket.on('comment:new', (data: { streamId: string; comment: any }) => {
      if (!data.streamId || !data.comment) return;
      
      const roomName = `stream:${data.streamId}`;
      socket.to(roomName).emit('comment:new', {
        streamId: data.streamId,
        comment: {
          ...data.comment,
          user: {
            id: socket.user?.id,
            username: socket.user?.username,
            displayName: socket.user?.displayName,
            avatarUrl: socket.user?.avatarUrl,
          },
        },
      });
    });

    socket.on('comment:like', (data: { streamId: string; commentId: string; likeCount: number }) => {
      if (!data.streamId || !data.commentId) return;
      
      const roomName = `stream:${data.streamId}`;
      socket.to(roomName).emit('comment:likeUpdate', {
        streamId: data.streamId,
        commentId: data.commentId,
        likeCount: data.likeCount,
      });
    });

    // Chat events
    socket.on('chat:join', (data: { conversationId: string }) => {
      if (!data.conversationId) return;
      
      const roomName = `chat:${data.conversationId}`;
      socket.join(roomName);
      console.log(`User ${socket.user?.username} joined chat room: ${roomName}`);
      
      // Notify others in the room
      socket.to(roomName).emit('chat:userJoined', {
        userId: socket.user?.id,
        username: socket.user?.username,
        displayName: socket.user?.displayName,
        avatarUrl: socket.user?.avatarUrl,
      });
    });

    socket.on('chat:leave', (data: { conversationId: string }) => {
      if (!data.conversationId) return;
      
      const roomName = `chat:${data.conversationId}`;
      socket.leave(roomName);
      console.log(`User ${socket.user?.username} left chat room: ${roomName}`);
      
      // Notify others in the room
      socket.to(roomName).emit('chat:userLeft', {
        userId: socket.user?.id,
        username: socket.user?.username,
      });
    });

    socket.on('chat:newMessage', (data: { conversationId: string; message: any }) => {
      if (!data.conversationId || !data.message) return;
      
      const roomName = `chat:${data.conversationId}`;
      socket.to(roomName).emit('chat:newMessage', {
        conversationId: data.conversationId,
        message: {
          ...data.message,
          sender: {
            id: socket.user?.id,
            username: socket.user?.username,
            displayName: socket.user?.displayName,
            avatarUrl: socket.user?.avatarUrl,
          },
        },
      });
    });

    socket.on('chat:typing', (data: { conversationId: string; isTyping: boolean }) => {
      if (!data.conversationId) return;
      
      const roomName = `chat:${data.conversationId}`;
      socket.to(roomName).emit('chat:typing', {
        conversationId: data.conversationId,
        userId: socket.user?.id,
        username: socket.user?.username,
        isTyping: data.isTyping,
      });
    });

    socket.on('chat:messageRead', (data: { conversationId: string; messageId: string }) => {
      if (!data.conversationId || !data.messageId) return;
      
      const roomName = `chat:${data.conversationId}`;
      socket.to(roomName).emit('chat:messageRead', {
        conversationId: data.conversationId,
        messageId: data.messageId,
        userId: socket.user?.id,
        readAt: new Date(),
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`User ${socket.user?.username} disconnected: ${reason}`);
      
      // Leave all rooms
      socket.rooms.forEach((room) => {
        if (room.startsWith('stream:')) {
          socket.to(room).emit('stream:userLeft', {
            userId: socket.user?.id,
            username: socket.user?.username,
          });
        } else if (room.startsWith('chat:')) {
          socket.to(room).emit('chat:userLeft', {
            userId: socket.user?.id,
            username: socket.user?.username,
          });
        }
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${socket.user?.username}:`, error);
    });
  });

  // Global error handler
  io.engine.on('connection_error', (err) => {
    console.error('Socket.IO connection error:', err);
  });
}

// Helper function to emit to specific stream room
export function emitToStream(io: SocketIOServer, streamId: string, event: string, data: any): void {
  const roomName = `stream:${streamId}`;
  io.to(roomName).emit(event, data);
}

// Helper function to emit to specific chat room
export function emitToChat(io: SocketIOServer, conversationId: string, event: string, data: any): void {
  const roomName = `chat:${conversationId}`;
  io.to(roomName).emit(event, data);
}

// Helper function to emit to specific user
export function emitToUser(io: SocketIOServer, userId: string, event: string, data: any): void {
  io.emit(event, { userId, ...data });
}
