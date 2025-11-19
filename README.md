# 🚀 IdeaSphere - Knowledge Sharing Platform for Students

> **The world's premier platform for students to share innovative solutions to global challenges**

IdeaSphere is a comprehensive, commercial-grade social platform where students can upload their innovative ideas for solving global problems, connect with like-minded individuals, discuss solutions, and crowdsource support for their projects.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)

## ✨ Features

### 🎯 Core Features

- **💡 Idea Sharing & Management**
  - Create, edit, and publish innovative ideas
  - Rich text editor with media support
  - Category-based organization
  - Premium content for subscribers
  - Draft and publish workflows

- **👥 Social Networking**
  - User profiles with university info
  - Follow system to connect with innovators
  - Comments and discussions
  - Like and engagement features
  - Real-time notifications

- **🤝 Collaboration**
  - Team formation for projects
  - Collaboration invitations
  - Role-based team management
  - Contribution tracking

- **💰 Monetization**
  - **Premium Subscriptions** (Stripe integration)
    - Free tier: Basic features
    - Premium tier ($9.99/mo): Unlimited ideas, premium content access
    - Enterprise tier ($49.99/mo): Advanced features, API access
  - **Crowdfunding/Donations** for project support
  - **Consulting Services** booking system
  - **Organization Partnerships** for project promotion

- **🔍 Discovery & Search**
  - Advanced search and filtering
  - Category-based browsing
  - Sort by popularity, recency, engagement
  - Recommendation engine

- **📊 Analytics**
  - View tracking
  - Engagement metrics
  - User statistics
  - Idea performance insights

### 🎨 User Experience

- Modern, responsive UI with Tailwind CSS
- Mobile-first design
- Dark mode ready
- Accessibility compliant
- Fast performance with React and Vite

## 🏗️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **TypeScript** - Type safety
- **PostgreSQL** - Primary database
- **Prisma ORM** - Database toolkit
- **JWT** - Authentication
- **Stripe** - Payment processing
- **Socket.io** - Real-time features
- **Nodemailer** - Email notifications

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Redux Toolkit** - State management
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Socket.io Client** - Real-time updates
- **React Hot Toast** - Notifications

### DevOps & Tools
- **Docker** - Containerization
- **Git** - Version control
- **ESLint** - Code linting
- **Prettier** - Code formatting

## 📋 Prerequisites

- Node.js >= 18.0.0
- PostgreSQL >= 14
- npm or yarn
- Stripe account (for payments)
- Git

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd IA15
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Set Up Environment Variables

#### Backend (.env)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
API_URL=http://localhost:5000
CLIENT_URL=http://localhost:3000

# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ideasphere?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

#### Frontend (.env)

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
```

### 4. Set Up Database

```bash
cd backend

# Generate Prisma Client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# (Optional) Seed database
npx prisma db seed
```

### 5. Start Development Servers

#### Terminal 1 - Backend
```bash
cd backend
npm run dev
```

Backend will run on: http://localhost:5000

#### Terminal 2 - Frontend
```bash
cd frontend
npm run dev
```

Frontend will run on: http://localhost:3000

## 🐳 Docker Deployment

### Build and Run with Docker Compose

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

Services will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Database: localhost:5432

## 📁 Project Structure

```
IA15/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Custom middleware
│   │   ├── models/          # Database models (Prisma)
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Utility functions
│   │   └── index.ts         # Entry point
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── store/           # Redux store
│   │   ├── hooks/           # Custom hooks
│   │   ├── utils/           # Utility functions
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   └── package.json
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
└── README.md
```

## 🔌 API Documentation

### Authentication Endpoints

```
POST   /api/auth/register       - Register new user
POST   /api/auth/login          - Login user
GET    /api/auth/profile        - Get user profile
PUT    /api/auth/profile        - Update profile
PUT    /api/auth/change-password - Change password
```

### Ideas Endpoints

```
GET    /api/ideas               - Get all ideas (with filters)
GET    /api/ideas/:slug         - Get idea by slug
POST   /api/ideas               - Create new idea
PUT    /api/ideas/:id           - Update idea
DELETE /api/ideas/:id           - Delete idea
POST   /api/ideas/:id/like      - Like/unlike idea
```

### Social Endpoints

```
POST   /api/social/comments     - Create comment
GET    /api/social/comments/:ideaId - Get comments
DELETE /api/social/comments/:id - Delete comment
POST   /api/social/follow/:userId - Follow/unfollow user
GET    /api/social/followers/:userId - Get followers
GET    /api/social/following/:userId - Get following
POST   /api/social/team/:ideaId/join - Join team
POST   /api/social/team/:ideaId/leave - Leave team
```

### Subscription Endpoints

```
GET    /api/subscription/plans  - Get subscription plans
POST   /api/subscription/checkout - Create checkout session
POST   /api/subscription/cancel - Cancel subscription
GET    /api/subscription/status - Get subscription status
POST   /api/subscription/donations - Create donation
POST   /api/subscription/donations/confirm - Confirm donation
```

## 💳 Payment Integration

### Stripe Setup

1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Stripe Dashboard
3. Set up webhook endpoint:
   - URL: `https://your-domain.com/api/subscription/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.deleted`, `customer.subscription.updated`
4. Add webhook secret to environment variables

### Subscription Tiers

| Tier | Price | Features |
|------|-------|----------|
| **Free** | $0/mo | Browse public ideas, Post up to 5 ideas, Basic commenting |
| **Premium** | $9.99/mo | Unlimited ideas, Premium content access, Priority support, Advanced analytics |
| **Enterprise** | $49.99/mo | All Premium features, Dedicated support, API access, Custom branding |

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test

# E2E tests
npm run test:e2e
```

## 📦 Building for Production

### Backend

```bash
cd backend
npm run build
npm start
```

### Frontend

```bash
cd frontend
npm run build
npm run preview
```

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation and sanitization
- SQL injection prevention (Prisma ORM)
- XSS protection
- CORS configuration
- Rate limiting
- Secure HTTP headers

## 🌍 Environment Variables

### Required Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT tokens
- `STRIPE_SECRET_KEY` - Stripe secret key

### Optional Variables

- `SMTP_*` - Email configuration
- `AWS_*` - S3 file storage
- `REDIS_URL` - Caching

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👨‍💻 Authors

- **IdeaSphere Team** - *Initial work*

## 🙏 Acknowledgments

- All student innovators making a difference
- Open source community
- Stripe for payment infrastructure
- Vercel for deployment platform

## 📞 Support

- Email: support@ideasphere.com
- Documentation: https://docs.ideasphere.com
- Discord: https://discord.gg/ideasphere

## 🗺️ Roadmap

### Phase 1 (Current)
- ✅ Core platform features
- ✅ Authentication & authorization
- ✅ Idea sharing & social features
- ✅ Premium subscriptions
- ✅ Crowdfunding

### Phase 2 (Q2 2024)
- [ ] Mobile applications (iOS/Android)
- [ ] Advanced analytics dashboard
- [ ] AI-powered idea recommendations
- [ ] Video content support
- [ ] Integration with GitHub for tech projects

### Phase 3 (Q3 2024)
- [ ] Organization partnerships portal
- [ ] Consulting marketplace
- [ ] Virtual events and webinars
- [ ] Mentor matching system
- [ ] Grant application assistance

### Phase 4 (Q4 2024)
- [ ] API for third-party integrations
- [ ] White-label solutions
- [ ] Advanced search with AI
- [ ] Blockchain verification for ideas
- [ ] International expansion

---

**Made with ❤️ for students changing the world**

🌟 Star us on GitHub if you find this project useful!
