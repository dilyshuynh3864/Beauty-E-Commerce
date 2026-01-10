# Deployment Guide

This guide covers deploying the forum application to production environments.

## Deployment Options

1. [Traditional Server Deployment](#traditional-server-deployment)
2. [Docker Deployment](#docker-deployment)
3. [Cloud Platform Deployment](#cloud-platform-deployment)

## Traditional Server Deployment

### Prerequisites

- Linux server (Ubuntu 20.04+ recommended)
- Root or sudo access
- Domain name (optional)
- SSL certificate (recommended for production)

### Step 1: Server Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js (using NodeSource repository)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install build essentials (required for some npm packages)
sudo apt install -y build-essential

# Install PM2 (process manager)
sudo npm install -g pm2

# Install nginx (web server/reverse proxy)
sudo apt install -y nginx

# Verify installations
node --version
npm --version
pm2 --version
nginx -v
```

### Step 2: Application Setup

```bash
# Create application directory
sudo mkdir -p /var/www/forum-app
cd /var/www/forum-app

# Clone repository
sudo git clone <repository-url> .

# Install dependencies
sudo npm install --production

# Create necessary directories
sudo mkdir -p database public/uploads logs

# Set permissions
sudo chown -R www-data:www-data /var/www/forum-app
sudo chmod -R 755 /var/www/forum-app
```

### Step 3: Environment Configuration

```bash
# Copy environment template
sudo cp .env.example .env

# Edit environment variables
sudo nano .env
```

Configure for production:
```env
NODE_ENV=production
PORT=3000
SESSION_SECRET=<generate-strong-secret>
DB_PATH=/var/www/forum-app/database/forum.db
UPLOAD_DIR=/var/www/forum-app/public/uploads
APP_URL=https://yourdomain.com
```

### Step 4: Initialize Database

```bash
sudo node scripts/init-db.js
```

### Step 5: Configure PM2

Create PM2 ecosystem file:

```bash
sudo nano ecosystem.config.js
```

```javascript
module.exports = {
  apps: [{
    name: 'forum-app',
    script: './server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '500M'
  }]
};
```

Start the application:
```bash
sudo pm2 start ecosystem.config.js
sudo pm2 save
sudo pm2 startup
```

### Step 6: Configure Nginx

Create nginx configuration:

```bash
sudo nano /etc/nginx/sites-available/forum-app
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Configuration (use Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Upload size limit
    client_max_body_size 10M;

    # Proxy to Node.js app
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static files
    location /css/ {
        alias /var/www/forum-app/public/css/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /js/ {
        alias /var/www/forum-app/public/js/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /images/ {
        alias /var/www/forum-app/public/images/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /uploads/ {
        alias /var/www/forum-app/public/uploads/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/forum-app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 7: SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

## Docker Deployment

### Dockerfile

Create `/d:/RMIT/group-project-wps-2025c-friends-1/Dockerfile`:

<file>
```dockerfile
# filepath: /d:/RMIT/group-project-wps-2025c-friends-1/Dockerfile
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Create necessary directories
RUN mkdir -p database public/uploads logs

# Set permissions
RUN chown -R node:node /app

# Switch to non-root user
USER node

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "server.js"]
