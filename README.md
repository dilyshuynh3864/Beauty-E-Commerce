# Group Project WPS 2025C - Friends Forum Application

A full-stack web forum application with user authentication, posts, comments, and voting system.

## Table of Contents
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [Technology Stack](#technology-stack)
- [Troubleshooting](#troubleshooting)

## Prerequisites

Before installing, ensure you have the following installed on your system:

- **Node.js** (v14.x or higher) - [Download](https://nodejs.org/)
- **npm** (v6.x or higher) - Comes with Node.js
- **SQLite3** - Usually comes pre-installed on most systems
- **Git** - For cloning the repository

Verify installations:
```bash
node --version
npm --version
sqlite3 --version
```

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd group-project-wps-2025c-friends-1
```

### 2. Install Dependencies

```bash
npm install
```

This will install all required packages listed in `package.json`:
- express (Web framework)
- express-session (Session management)
- bcrypt (Password hashing)
- better-sqlite3 (SQLite database driver)
- multer (File upload handling)
- express-validator (Input validation)

### 3. Set Up Environment Variables

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` and configure the following variables:
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Session Secret (Generate a strong random string)
SESSION_SECRET=your-super-secret-random-string-here

# Database Configuration
DB_PATH=./database/forum.db

# Upload Configuration
UPLOAD_DIR=./public/uploads
MAX_FILE_SIZE=5242880

# Application URL
APP_URL=http://localhost:3000
```

**Important**: Generate a strong SESSION_SECRET using:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Initialize the Database

The database will be automatically created on first run. To manually initialize:

```bash
node scripts/init-db.js
```

This creates:
- `database/forum.db` - Main database file
- All necessary tables (users, posts, comments, votes)
- Sample data (optional)

## Configuration

### Database Configuration

The application uses SQLite3. Configuration in `database/db-config.js`:

```javascript
{
  filename: process.env.DB_PATH || './database/forum.db',
  verbose: console.log // Enable SQL logging in development
}
```

### Session Configuration

Configure session settings in your application:
- Session timeout: 24 hours
- Cookie security: httpOnly, sameSite
- Store: MemoryStore (for production, consider using a persistent store)

### File Upload Configuration

Default settings in `.env`:
- Max file size: 5MB
- Allowed types: images (jpg, jpeg, png, gif)
- Storage: `public/uploads/`

## Running the Application

### Development Mode

```bash
npm run dev
```

This starts the server with nodemon for auto-restart on file changes.

### Production Mode

```bash
npm start
```

### Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

## Project Structure

```
group-project-wps-2025c-friends-1/
├── database/
│   ├── db-config.js          # Database configuration
│   ├── forum.db               # SQLite database file
│   └── schema.sql             # Database schema
├── public/
│   ├── css/                   # Stylesheets
│   ├── js/
│   │   ├── auth-check.js      # Authentication checking
│   │   ├── vote.js            # Voting system
│   │   └── comments.js        # Comment handling
│   ├── images/                # Static images
│   └── uploads/               # User uploaded files
├── routes/
│   ├── auth.js                # Authentication routes
│   ├── posts.js               # Post management routes
│   └── api.js                 # API endpoints
├── views/
│   ├── index.html             # Home page
│   ├── forum.html             # Forum listing
│   ├── discussion-page.html   # Post detail page
│   └── login.html             # Login page
├── middleware/
│   └── auth.js                # Authentication middleware
├── scripts/
│   └── init-db.js             # Database initialization
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore file
├── package.json               # Node.js dependencies
├── server.js                  # Main application file
└── README.md                  # This file
```

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **SQLite3** - Database
- **bcrypt** - Password hashing
- **express-session** - Session management

### Frontend
- **Vanilla JavaScript** - No framework
- **CSS3** - Styling
- **HTML5** - Markup

### Key Features
- User authentication (register/login/logout)
- Post creation and management
- Comment system
- Vote/like system
- File upload support
- Session-based authentication
- Input validation and sanitization

## Troubleshooting

### Common Issues

#### 1. Database Connection Error
```
Error: Cannot open database
```
**Solution**: Ensure the `database/` directory exists and has write permissions:
```bash
mkdir -p database
chmod 755 database
```

#### 2. Session Store Warning
```
WARNING: MemoryStore is not designed for production
```
**Solution**: For production, use a persistent session store like `connect-sqlite3`:
```bash
npm install connect-sqlite3
```

#### 3. File Upload Error
```
Error: ENOENT: no such file or directory
```
**Solution**: Create the uploads directory:
```bash
mkdir -p public/uploads
chmod 755 public/uploads
```

#### 4. Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::3000
```
**Solution**: Change the port in `.env` or kill the process using port 3000:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

#### 5. Module Not Found
```
Error: Cannot find module 'express'
```
**Solution**: Reinstall dependencies:
```bash
rm -rf node_modules package-lock.json
npm install
```

### Debug Mode

Enable detailed logging:
```bash
NODE_ENV=development npm run dev
```

### Database Reset

To reset the database:
```bash
rm database/forum.db
node scripts/init-db.js
```

## Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

## Support

For issues and questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review application logs in the console
3. Contact the development team

## License

[Your License Here]
