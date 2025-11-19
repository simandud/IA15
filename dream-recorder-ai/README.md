# Dream Recorder AI 🌙✨

A comprehensive AI-powered dream recording and analysis platform that helps users capture, analyze, and visualize their dreams with cutting-edge AI technology.

## 🚀 Features

### Core Features
- **Dream Recording**: Capture dreams through text, voice, or import
- **AI Analysis**: Advanced dream interpretation using GPT-4 and psychological patterns
- **Video Generation**: Transform dreams into AI-generated videos using Stable Diffusion
- **Dream Diary**: Comprehensive dream journaling with tags, emotions, and symbols
- **Community Sharing**: Share dreams publicly or with friends
- **Premium Therapy**: Book sessions with certified dream therapists
- **Analytics Dashboard**: Track patterns, emotions, and insights over time

### AI-Powered Analysis
- **Psychological Insights**: Jungian, Freudian, and modern cognitive perspectives
- **Symbol Detection**: Automatic identification and interpretation of dream symbols
- **Emotion Analysis**: Sentiment analysis and emotional pattern recognition
- **Pattern Recognition**: Identify recurring themes, symbols, and emotions
- **Personalized Recommendations**: AI-generated suggestions based on dream content

### Video Generation
- **Multiple Styles**: Cinematic, artistic, surreal, realistic, and animated
- **Scene Composition**: AI-generated scenes from dream fragments
- **Custom Duration**: 15-60 second videos
- **HD Quality**: 1920x1080 resolution
- **Soundtrack**: Optional AI-generated background music

### Community Features
- **Public Feed**: Discover and explore dreams from the community
- **Likes & Comments**: Engage with other dreamers
- **Following System**: Follow interesting dreamers
- **Dream Sharing**: Share dreams across social platforms
- **Featured Dreams**: Curated selection of exceptional dreams

### Therapy & Wellness
- **Certified Therapists**: Access to professional dream therapists
- **Session Booking**: Schedule video, audio, or chat sessions
- **Session Notes**: Keep track of insights and progress
- **Homework & Resources**: Therapeutic exercises and materials
- **Session Recordings**: Optional recording and transcription

### Subscription Tiers

#### Free Tier
- 10 dreams per month
- Basic AI analysis
- Community access
- Public dream sharing

#### Premium Tier ($9.99/month)
- Unlimited dreams
- 10 video generations per month
- Advanced analytics
- 2 therapy sessions per month
- Ad-free experience
- Custom themes
- Data export

#### Pro Tier ($29.99/month)
- Everything in Premium
- Unlimited video generation
- Unlimited therapy sessions
- Priority support
- API access
- Advanced pattern analysis
- White-label options

## 🏗️ Tech Stack

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Cache**: Redis
- **Queue**: Bull (for async tasks)
- **Authentication**: JWT with refresh tokens
- **Payment**: Stripe
- **Email**: Nodemailer
- **Real-time**: Socket.IO
- **File Storage**: AWS S3 / Cloudinary
- **Video Processing**: FFmpeg
- **AI Services**:
  - OpenAI GPT-4 for analysis
  - DALL-E 3 for image generation
  - Replicate for video generation
  - Natural.js for NLP
  - TensorFlow.js for ML

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State Management**: Zustand + React Query
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Animations**: Framer Motion
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts + D3.js
- **3D Graphics**: Three.js + React Three Fiber
- **Real-time**: Socket.IO Client
- **Payment**: Stripe Elements

## 📁 Project Structure

```
dream-recorder-ai/
├── backend/
│   ├── src/
│   │   ├── models/              # Mongoose models
│   │   │   ├── User.model.ts
│   │   │   ├── Dream.model.ts
│   │   │   ├── Symbol.model.ts
│   │   │   ├── Interpretation.model.ts
│   │   │   ├── Comment.model.ts
│   │   │   ├── TherapySession.model.ts
│   │   │   ├── Subscription.model.ts
│   │   │   ├── Notification.model.ts
│   │   │   └── DreamPattern.model.ts
│   │   ├── controllers/         # Route controllers
│   │   │   ├── auth.controller.ts
│   │   │   └── dream.controller.ts
│   │   ├── services/            # Business logic
│   │   │   ├── ai/
│   │   │   │   ├── dreamAnalysis.service.ts
│   │   │   │   └── videoGeneration.service.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── email.service.ts
│   │   │   └── payment.service.ts
│   │   ├── routes/              # API routes
│   │   │   ├── auth.routes.ts
│   │   │   ├── dream.routes.ts
│   │   │   ├── user.routes.ts
│   │   │   ├── therapy.routes.ts
│   │   │   ├── subscription.routes.ts
│   │   │   └── ... (more routes)
│   │   ├── middleware/          # Express middleware
│   │   │   ├── auth.middleware.ts
│   │   │   ├── errorHandler.ts
│   │   │   └── requestLogger.ts
│   │   └── server.ts            # Express app setup
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   ├── pages/               # Page components
│   │   ├── hooks/               # Custom hooks
│   │   ├── services/            # API services
│   │   ├── store/               # State management
│   │   ├── utils/               # Utility functions
│   │   ├── types/               # TypeScript types
│   │   ├── App.tsx              # Main app component
│   │   ├── main.tsx             # Entry point
│   │   └── index.css            # Global styles
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
└── README.md
```

## 🔧 Installation & Setup

### Prerequisites
- Node.js 18+
- MongoDB 6+
- Redis (optional, for caching)
- FFmpeg (for video processing)

### Environment Variables

Create `.env` files in both backend and frontend directories:

#### Backend `.env`
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/dream-recorder-ai
JWT_SECRET=your-secret-key
OPENAI_API_KEY=your-openai-key
REPLICATE_API_KEY=your-replicate-key
STRIPE_SECRET_KEY=your-stripe-key
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-password
```

### Installation

```bash
# Install all dependencies
npm run install:all

# Start development servers
npm run dev

# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend

# Build for production
npm run build

# Run tests
npm test
```

## 📊 Database Models

### User Model
- Personal information
- Authentication (JWT, OAuth)
- Subscription & payment info
- Preferences & settings
- Statistics & achievements
- Social features (followers, following)

### Dream Model
- Dream content & fragments
- Emotions & symbols
- AI analysis results
- Video generation data
- Community features (likes, comments, shares)
- Metadata & timestamps

### Symbol Model
- Symbol definitions
- Common interpretations
- Cultural meanings
- Psychological significance
- Related symbols
- Usage statistics

### Therapy Session Model
- Session details
- Therapist & client info
- Notes & outcomes
- Resources & homework
- Payment & booking info

### Subscription Model
- Plan details
- Billing information
- Usage tracking
- Payment history
- Feature access

## 🎨 Frontend Architecture

### State Management
- **Auth State**: Zustand store for authentication
- **Server State**: React Query for API data
- **Local State**: React hooks for component state

### Routing
- Public routes (home, login, register)
- Protected routes (dashboard, dreams, therapy)
- Role-based access control

### Component Structure
- **Layout**: Responsive layout with navigation
- **Pages**: Full-page components
- **Components**: Reusable UI components
- **Hooks**: Custom React hooks
- **Services**: API integration layer

## 🔒 Security Features

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting
- CORS protection
- Helmet.js security headers
- Input validation & sanitization
- SQL injection protection
- XSS protection
- CSRF protection

## 🚀 Deployment

### Backend Deployment
- Docker containerization
- Environment-based configuration
- Database migrations
- Health check endpoints
- Logging & monitoring

### Frontend Deployment
- Optimized production build
- CDN for static assets
- Progressive Web App (PWA) support
- Service worker for offline support

## 📈 Analytics & Insights

- Dream frequency tracking
- Emotion pattern analysis
- Symbol occurrence statistics
- Sleep quality correlation
- Lucid dream frequency
- Nightmare tracking
- Recurring theme identification
- Personalized insights

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🆘 Support

For support, email support@dreamrecorder.ai or join our Discord community.

## 🎯 Roadmap

- [ ] Mobile apps (iOS & Android)
- [ ] Voice recording with transcription
- [ ] Dream sharing on social media
- [ ] Advanced ML models for pattern detection
- [ ] VR dream visualization
- [ ] Dream collaboration features
- [ ] Multi-language support
- [ ] Advanced export options (PDF, CSV, JSON)
- [ ] Integration with sleep trackers
- [ ] Dream prediction algorithms

## 📸 Screenshots

(Screenshots would be added here in a real project)

## 🌟 Acknowledgments

- OpenAI for GPT-4 and DALL-E
- Replicate for Stable Diffusion
- All the amazing open-source libraries used in this project

---

**Made with ❤️ by the Dream Recorder AI Team**
