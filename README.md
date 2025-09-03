# Pikmi Streaming Backend API

A comprehensive streaming platform backend built with Node.js, TypeScript, Express.js, PostgreSQL, TypeORM, Socket.IO, and Agora integration.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **Streaming Management**: Create, manage, and control live streams
- **Real-time Comments**: Live commenting system with Socket.IO
- **Direct Messaging**: Private chat between users
- **Agora Integration**: Video/audio streaming with token generation
- **WebSocket Support**: Real-time features for live interactions
- **API Documentation**: Auto-generated Swagger/OpenAPI documentation
- **Rate Limiting**: Protection against abuse
- **Input Validation**: Comprehensive request validation with Joi
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Database**: PostgreSQL with TypeORM for robust data management
- **Docker Support**: Easy deployment with Docker Compose

## 🛠 Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **ORM**: TypeORM
- **Real-time**: Socket.IO
- **Streaming**: Agora SDK
- **Authentication**: JWT
- **Validation**: Joi
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker & Docker Compose

## 📁 Project Structure

```
src/
├── config/         # Database, Agora, and other configurations
├── controllers/    # Route handlers
├── middleware/     # Auth, validation, error handling
├── models/         # TypeORM entities
├── routes/         # Express routers
├── services/       # Business logic
├── utils/          # Helpers, validation schemas
├── app.ts          # Express app setup
└── server.ts       # Server entry point
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL 15+
- Redis (optional, for caching)
- Docker & Docker Compose (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd pikmi-streaming-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=postgres
   DB_DATABASE=pikmi_streaming
   
   # JWT
   JWT_SECRET=your-super-secret-jwt-key
   
   # Agora
   AGORA_APP_ID=your-agora-app-id
   AGORA_APP_CERTIFICATE=your-agora-app-certificate
   ```

4. **Database Setup**
   ```bash
   # Create PostgreSQL database
   createdb pikmi_streaming
   ```

5. **Run the application**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm run build
   npm start
   ```

### Using Docker

1. **Start all services**
   ```bash
   docker-compose up -d
   ```

2. **View logs**
   ```bash
   docker-compose logs -f api
   ```

3. **Stop services**
   ```bash
   docker-compose down
   ```

## 📚 API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/api/health

## 🔗 API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - Register new user
- `POST /login` - User login
- `GET /profile` - Get user profile
- `PUT /profile` - Update user profile
- `PUT /change-password` - Change password
- `POST /refresh-token` - Refresh JWT token

### Streams (`/api/streams`)
- `GET /` - Get streams with pagination/filtering
- `POST /` - Create new stream
- `GET /:streamId` - Get stream by ID
- `PUT /:streamId` - Update stream
- `PUT /:streamId/start` - Start stream
- `PUT /:streamId/end` - End stream
- `DELETE /:streamId` - Delete stream
- `GET /my/streams` - Get user's streams

### Comments (`/api/streams/:streamId/comments`)
- `GET /` - Get stream comments
- `POST /` - Create comment
- `PUT /:commentId` - Update comment
- `DELETE /:commentId` - Delete comment
- `POST /:commentId/like` - Like/unlike comment

### Chat (`/api/chat`)
- `POST /messages` - Send message
- `GET /conversations` - Get user conversations
- `GET /conversations/:conversationId/messages` - Get conversation messages
- `PUT /conversations/:conversationId/read` - Mark messages as read
- `DELETE /messages/:messageId` - Delete message

### Agora (`/api/agora`)
- `GET /config` - Get Agora configuration
- `POST /token` - Generate RTC token

## 🔌 WebSocket Events

### Stream Events
- `stream:join` - Join stream room
- `stream:leave` - Leave stream room
- `stream:viewerCount` - Update viewer count
- `comment:new` - New comment broadcast
- `comment:like` - Comment like update

### Chat Events
- `chat:join` - Join chat room
- `chat:leave` - Leave chat room
- `chat:newMessage` - New message broadcast
- `chat:typing` - Typing indicator
- `chat:messageRead` - Message read status

## 🗄 Database Schema

### Core Entities
- **User**: User accounts with profiles and preferences
- **Stream**: Live streaming sessions with metadata
- **Comment**: Stream comments with threading support
- **Message**: Direct messages between users
- **Conversation**: Chat conversation management

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting
- CORS protection
- Helmet security headers
- Input validation and sanitization
- SQL injection protection via TypeORM

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix
```

## 🚀 Deployment

### Production Environment Variables

```env
NODE_ENV=production
PORT=3000
DB_HOST=your-db-host
DB_PASSWORD=your-secure-password
JWT_SECRET=your-very-secure-jwt-secret
AGORA_APP_ID=your-agora-app-id
AGORA_APP_CERTIFICATE=your-agora-app-certificate
```

### Docker Production

```bash
# Build production image
docker build -t pikmi-api .

# Run with production environment
docker run -d \
  --name pikmi-api \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e DB_HOST=your-db-host \
  pikmi-api
```

## 📝 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 5432 |
| `DB_USERNAME` | Database username | postgres |
| `DB_PASSWORD` | Database password | postgres |
| `DB_DATABASE` | Database name | pikmi_streaming |
| `JWT_SECRET` | JWT secret key | - |
| `JWT_EXPIRES_IN` | JWT expiration | 7d |
| `AGORA_APP_ID` | Agora App ID | - |
| `AGORA_APP_CERTIFICATE` | Agora App Certificate | - |
| `CORS_ORIGIN` | CORS allowed origins | http://localhost:3000 |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | 900000 |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | 100 |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the API documentation at `/api-docs`

## 🔄 Version History

- **v1.0.0** - Initial release with core streaming features
  - Authentication system
  - Stream management
  - Real-time comments
  - Direct messaging
  - Agora integration
  - WebSocket support
  - API documentation
