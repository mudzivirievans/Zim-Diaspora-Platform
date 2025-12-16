# Deployment Guide

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   cd client && npm install && cd ..
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Set up database:**
   - Create a PostgreSQL database
   - Update DATABASE_URL in .env
   - Run setup script:
   ```bash
   npm run setup-db
   ```

4. **Start development servers:**
   ```bash
   npm run dev
   ```

   - Backend: http://localhost:5000
   - Frontend: http://localhost:3000

## Production Deployment

### Option 1: Railway.app

1. Create account at [Railway.app](https://railway.app)
2. Create new project
3. Add PostgreSQL service
4. Add Node.js service
5. Connect GitHub repository
6. Set environment variables in Railway dashboard
7. Deploy

### Option 2: Render.com

1. Create account at [Render.com](https://render.com)
2. Create new Web Service
3. Connect GitHub repository
4. Set build command: `npm install && cd client && npm install && npm run build && cd ..`
5. Set start command: `npm start`
6. Add PostgreSQL database
7. Set environment variables
8. Deploy

### Option 3: Docker

1. Build Docker image:
   ```bash
   docker build -t zim-diaspora-platform .
   ```

2. Run container:
   ```bash
   docker run -p 5000:5000 \
     -e DATABASE_URL=your-database-url \
     -e JWT_SECRET=your-secret \
     zim-diaspora-platform
   ```

## Environment Variables

Required environment variables:

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `NODE_ENV` - Set to "production" for production
- `PORT` - Server port (default: 5000)
- `FRONTEND_URL` - Frontend URL for CORS

Optional:
- `CLOUDINARY_CLOUD_NAME` - For image uploads
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `OPENAI_API_KEY` - For content moderation
- `TWILIO_ACCOUNT_SID` - For SMS verification
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`
- `EMAIL_SERVICE` - Email service configuration
- `EMAIL_USER`
- `EMAIL_PASS`

## Database Setup

1. Create PostgreSQL database
2. Run migration:
   ```bash
   npm run setup-db
   ```

This will:
- Create all tables
- Seed professions
- Seed countries
- Seed initial survival guides
- Create admin user (email: admin@zimbabweandiaspora.com, password: admin123 - CHANGE THIS!)

## Post-Deployment

1. **Change admin password** immediately
2. **Set up email/SMS services** for verification codes
3. **Configure Cloudinary** for image uploads
4. **Set up OpenAI API** for content moderation
5. **Configure CORS** for your domain
6. **Set up SSL/HTTPS** (required for production)

## Monitoring

- Check server logs regularly
- Monitor database performance
- Set up error tracking (e.g., Sentry)
- Monitor API response times

## Scaling

- Use connection pooling for database
- Consider Redis for caching
- Use CDN for static assets
- Set up load balancing for high traffic





