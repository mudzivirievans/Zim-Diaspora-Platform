# Quick Start Guide

## Getting Started in 5 Minutes

### 1. Install Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..
```

### 2. Set Up Database

Create a PostgreSQL database and update `.env`:

```bash
cp .env.example .env
# Edit .env and add your DATABASE_URL
```

### 3. Initialize Database

```bash
npm run setup-db
```

This will:
- Create all database tables
- Seed professions (7 major categories)
- Seed countries (7 major destinations)
- Create admin user (email: admin@zimbabweandiaspora.com, password: admin123)
- Seed initial survival guides

**⚠️ IMPORTANT: Change the admin password immediately after first login!**

### 4. Start Development Server

```bash
npm run dev
```

- Backend API: http://localhost:5000
- Frontend: http://localhost:3000

### 5. Test the Application

1. Open http://localhost:3000
2. Click "Sign Up"
3. Create an account (use email or phone)
4. Enter verification code (check console logs for now)
5. Start exploring!

## Default Admin Account

- **Email:** admin@zimbabweandiaspora.com
- **Password:** admin123
- **⚠️ CHANGE THIS IMMEDIATELY IN PRODUCTION!**

## Features Implemented

✅ User authentication (email/phone + verification)
✅ User profiles with profession selection
✅ Main Arena (community feed with posts, likes, comments)
✅ Professional Networks (7 profession hubs)
✅ Survival Guides (pre-populated for 7 countries)
✅ Emergency SOS system
✅ Events & Meetups
✅ Content moderation (AI + manual review)
✅ Admin dashboard

## Next Steps

1. **Configure Email/SMS:** Set up Twilio or SendGrid for verification codes
2. **Set up Cloudinary:** For image uploads in posts
3. **Configure OpenAI:** For advanced content moderation
4. **Deploy:** Follow DEPLOYMENT.md for production deployment

## Troubleshooting

### Database Connection Error
- Check DATABASE_URL in .env
- Ensure PostgreSQL is running
- Verify database exists

### Port Already in Use
- Change PORT in .env
- Or kill the process using the port

### Module Not Found
- Run `npm install` again
- Delete node_modules and reinstall

## Support

For issues or questions, check the main README.md or DEPLOYMENT.md files.





