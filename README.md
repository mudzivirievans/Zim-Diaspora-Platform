# Zim Diaspora Platform - MVP

A comprehensive platform connecting the Zimbabwean diaspora community worldwide.

## Features (MVP)

- User authentication and profiles
- Main Arena (community feed)
- Professional networks hub
- Country survival guides
- Emergency support network
- Events and meetups
- Content moderation

## Tech Stack

- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Frontend:** React
- **Authentication:** JWT
- **File Storage:** Cloudinary
- **Hosting:** Railway/Render

## Setup Instructions

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   cd client && npm install && cd ..
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Set up the database:
   ```bash
   npm run setup-db
   ```

5. Start development server:
   ```bash
   npm run dev
   ```

The API will run on `http://localhost:5000` and the frontend on `http://localhost:3000`.

## Database Schema

The database includes tables for:
- Users and authentication
- Posts, comments, and likes
- Professional networks
- Survival guides
- Events and RSVPs
- Emergency alerts
- Content moderation

## API Endpoints

- `/api/auth` - Authentication (signup, login, verification)
- `/api/users` - User profiles
- `/api/posts` - Main Arena posts
- `/api/professions` - Professional networks
- `/api/guides` - Survival guides
- `/api/emergency` - Emergency support
- `/api/events` - Events and meetups
- `/api/admin` - Admin functions

## Development

- Backend: `npm run server`
- Frontend: `npm run client`
- Both: `npm run dev`

## Production

1. Build frontend: `npm run build`
2. Start server: `npm start`

## License

MIT





