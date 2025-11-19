# IdeaSphere - Intangible Marketplace 💡

A comprehensive, enterprise-grade marketplace platform for buying and selling ideas, concepts, and intellectual property. Built with modern technologies including Node.js, Express, MongoDB, React, Redux, and Socket.IO.

## 🌟 Features

### Core Marketplace Features
- **Idea Listings**: Create, browse, and purchase creative ideas across multiple categories
- **Multiple Pricing Models**: Fixed price, auction, negotiable, and licensing options
- **Real-time Bidding**: Live auction system with WebSocket support
- **AI-Powered Evaluation**: Automated originality assessment, value estimation, and pitch generation using OpenAI GPT-4
- **Private Negotiation Rooms**: Encrypted messaging for private deal discussions
- **Secure Payments**: Integrated Stripe payment processing with escrow support
- **Commission System**: Automated platform fee calculation and distribution

### Advanced Features
- **AI Evaluation Service**:
  - Originality scoring and similarity detection
  - Market value estimation based on historical data
  - Automated pitch generation (full pitch + elevator pitch)
  - Feasibility analysis (technical, market, legal)
  - Sentiment analysis and keyword extraction

- **Real-time Communication**:
  - Live chat with typing indicators
  - Real-time bid notifications
  - WebSocket-powered auction updates
  - Push notifications for important events

- **User Management**:
  - Reputation system with levels and badges
  - Detailed user profiles with portfolios
  - Follow/follower system
  - Activity tracking and statistics

- **Search & Discovery**:
  - Full-text search across ideas and users
  - Advanced filtering (category, type, price range, etc.)
  - Similar ideas recommendation
  - Trending and featured content

- **Reviews & Ratings**:
  - Multi-dimensional rating system
  - Verified purchase reviews
  - Helpful votes
  - Seller response capability

- **Transaction Management**:
  - Comprehensive transaction tracking
  - Escrow system for buyer protection
  - Automated revenue distribution
  - Dispute resolution system

- **Admin Dashboard**:
  - Content moderation tools
  - User management
  - Platform analytics
  - Revenue reporting

## 🏗️ Architecture

### Backend Structure
```
idea-marketplace/
├── server.js                 # Main server entry point
├── models/                   # Mongoose schemas
│   ├── User.js              # User model with authentication
│   ├── Idea.js              # Idea listings model
│   ├── Bid.js               # Bidding system model
│   ├── Transaction.js       # Payment transactions
│   ├── Message.js           # Messaging system
│   ├── Conversation.js      # Chat conversations
│   ├── Review.js            # Reviews and ratings
│   ├── Notification.js      # Notification system
│   ├── Category.js          # Categories management
│   ├── Dispute.js           # Dispute resolution
│   └── Report.js            # Content reporting
├── routes/                   # API route handlers
│   ├── auth.js              # Authentication endpoints
│   ├── ideas.js             # Idea CRUD operations
│   ├── bids.js              # Bidding endpoints
│   ├── users.js             # User management
│   ├── messages.js          # Messaging APIs
│   ├── transactions.js      # Transaction handling
│   ├── reviews.js           # Review system
│   ├── payments.js          # Payment processing
│   ├── notifications.js     # Notification APIs
│   ├── search.js            # Search functionality
│   ├── analytics.js         # Analytics endpoints
│   ├── admin.js             # Admin panel APIs
│   └── ai.js                # AI evaluation APIs
├── services/                 # Business logic services
│   └── aiEvaluationService.js  # AI-powered evaluation
├── middleware/               # Express middleware
│   ├── auth.js              # JWT authentication
│   └── errorHandler.js      # Error handling
├── config/                   # Configuration files
│   ├── redis.js             # Redis setup & caching
│   ├── queue.js             # Bull queue system
│   └── passport.js          # Passport strategies
├── sockets/                  # WebSocket handlers
│   └── index.js             # Socket.IO event handlers
├── jobs/                     # Scheduled tasks
│   └── scheduler.js         # Cron jobs
└── utils/                    # Utility functions
    ├── logger.js            # Winston logging
    └── emailSender.js       # Email notifications
```

### Frontend Structure
```
client/
├── src/
│   ├── App.js               # Main React component
│   ├── store/               # Redux state management
│   │   ├── index.js         # Store configuration
│   │   └── slices/          # Redux slices
│   │       ├── authSlice.js
│   │       ├── ideaSlice.js
│   │       ├── chatSlice.js
│   │       ├── notificationSlice.js
│   │       └── uiSlice.js
│   ├── services/            # API services
│   │   └── api.js           # Axios configuration
│   ├── pages/               # Page components
│   ├── components/          # Reusable components
│   ├── layouts/             # Layout components
│   └── utils/               # Frontend utilities
└── package.json
```

## 📦 Tech Stack

### Backend
- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Caching**: Redis
- **Queue System**: Bull (Redis-based)
- **Real-time**: Socket.IO
- **Authentication**: JWT + Passport.js
- **AI**: OpenAI GPT-4 API
- **NLP**: Natural.js, Sentiment analysis
- **Payments**: Stripe
- **Email**: Nodemailer
- **File Storage**: Cloudinary
- **Logging**: Winston
- **Task Scheduling**: node-cron

### Frontend
- **Framework**: React 18
- **State Management**: Redux Toolkit
- **Data Fetching**: React Query
- **Routing**: React Router v6
- **Forms**: React Hook Form + Yup
- **Styling**: Tailwind CSS
- **UI Components**: Headless UI, Heroicons
- **Animations**: Framer Motion
- **Charts**: Recharts
- **Real-time**: Socket.IO Client
- **Payments**: Stripe React SDK

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- Redis (v6 or higher)
- Stripe Account (for payments)
- OpenAI API Key (for AI features)
- SMTP Server (for emails)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd idea-marketplace
```

2. **Install backend dependencies**
```bash
npm install
```

3. **Install frontend dependencies**
```bash
cd client
npm install
cd ..
```

4. **Environment Configuration**

Create a `.env` file in the root directory:
```env
# Server
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/idea-marketplace

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_REFRESH_EXPIRE=30d

# Session
SESSION_SECRET=your-session-secret

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
FROM_EMAIL=noreply@ideasphere.com
FROM_NAME=IdeaSphere Marketplace

# OpenAI
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4-turbo-preview

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLIC_KEY=pk_test_your_stripe_public_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Feature Flags
ENABLE_AI_EVALUATION=true
ENABLE_REAL_TIME_BIDDING=true
```

5. **Start Services**

Make sure MongoDB and Redis are running:
```bash
# MongoDB
mongod

# Redis
redis-server
```

6. **Run the Application**

Development mode (both frontend and backend):
```bash
# Terminal 1 - Backend
npm run dev

# Terminal 2 - Frontend
cd client
npm start
```

Or run both concurrently:
```bash
npm run dev:full
```

7. **Access the Application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- Health Check: http://localhost:5000/api/health

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/verify-email/:token` - Verify email address
- `POST /api/auth/forgot-password` - Request password reset
- `PUT /api/auth/reset-password/:token` - Reset password

### Idea Endpoints
- `GET /api/ideas` - Get all ideas (with filters)
- `GET /api/ideas/:id` - Get idea details
- `POST /api/ideas` - Create new idea
- `PUT /api/ideas/:id` - Update idea
- `DELETE /api/ideas/:id` - Delete idea
- `POST /api/ideas/:id/favorite` - Add to favorites
- `POST /api/ideas/:id/publish` - Publish idea

### Bidding Endpoints
- `POST /api/bids` - Place a bid
- `GET /api/bids/idea/:ideaId` - Get bids for an idea
- `GET /api/bids/my-bids` - Get user's bids
- `DELETE /api/bids/:id` - Withdraw bid
- `POST /api/bids/:id/accept` - Accept bid (seller)
- `POST /api/bids/:id/counter` - Counter offer (seller)

### User Endpoints
- `GET /api/users/me` - Get current user profile
- `PUT /api/users/me` - Update profile
- `GET /api/users/:id` - Get user by ID
- `POST /api/users/:id/follow` - Follow user
- `GET /api/users/me/dashboard` - Get dashboard data

### Payment Endpoints
- `POST /api/payments/create-payment-intent` - Create payment
- `POST /api/payments/process-purchase` - Complete purchase

### AI Endpoints
- `POST /api/ai/quick-eval` - Quick idea evaluation
- `POST /api/ai/evaluate/:ideaId` - Full AI evaluation

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on sensitive endpoints
- CORS configuration
- Helmet.js security headers
- Input validation and sanitization
- SQL injection prevention (NoSQL)
- XSS protection
- Session management
- Two-factor authentication support

## 📊 Database Models

### Key Collections
- **users**: User accounts and profiles
- **ideas**: Idea listings
- **bids**: Auction bids
- **transactions**: Payment transactions
- **messages**: Chat messages
- **conversations**: Chat conversations
- **reviews**: User reviews
- **notifications**: System notifications
- **categories**: Idea categories
- **disputes**: Transaction disputes
- **reports**: Content reports

## 🎯 Development Roadmap

### Implemented Features ✅
- User authentication and authorization
- Idea creation and management
- Real-time bidding system
- AI-powered evaluation
- Payment processing
- Messaging system
- Notification system
- Review and rating system
- Search and filtering
- Admin panel

### Future Enhancements 🚧
- Mobile applications (React Native)
- Blockchain integration for IP rights
- Advanced analytics dashboard
- Video pitch support
- Multi-language support
- API for third-party integrations
- Machine learning-based recommendations
- NFT minting for ideas
- Collaboration tools
- Idea versioning system

## 🧪 Testing

Run tests:
```bash
npm test
```

Run tests with coverage:
```bash
npm run test:coverage
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Team

- **Development Team**: Full-stack developers
- **AI Team**: Machine learning engineers
- **Design Team**: UI/UX designers
- **QA Team**: Quality assurance specialists

## 📧 Support

For support, email support@ideasphere.com or join our Slack channel.

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Stripe for payment processing
- MongoDB for database
- The open-source community

---

**Built with ❤️ for innovators and creators worldwide**
