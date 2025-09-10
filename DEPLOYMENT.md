# SSH Monitor Deployment Guide

This guide covers different deployment scenarios for the SSH Monitor system.

## Quick Start

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

3. **Access**: http://your-domain:5000

## Deployment Scenarios

### 1. Same Domain Deployment (Recommended)

When both frontend and backend are served from the same domain:

**Example**: `https://monitor.yourdomain.com`

- ✅ **No configuration needed** - works automatically
- ✅ **WebSocket connections work seamlessly**
- ✅ **No CORS issues**

### 2. Different Subdomains

**Example**: 
- Frontend: `https://app.yourdomain.com`
- Backend: `https://api.yourdomain.com`

**Configuration**:
```bash
# Set environment variable before building
VITE_BACKEND_URL=https://api.yourdomain.com npm run build
```

### 3. Different Domains

**Example**:
- Frontend: `https://monitor.example.com`
- Backend: `https://api.different.com`

**Configuration**:
```bash
# Set environment variable before building
VITE_BACKEND_URL=https://api.different.com npm run build
```

### 4. Nginx Reverse Proxy

**nginx.conf**:
```nginx
server {
    listen 80;
    server_name monitor.yourdomain.com;
    
    # Serve static files
    location / {
        root /path/to/ssh-monitor/frontend/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # Proxy API requests
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Proxy WebSocket
    location /socket.io {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 5. Apache Reverse Proxy

**.htaccess**:
```apache
RewriteEngine On

# Proxy API requests
RewriteRule ^api/(.*)$ http://localhost:5000/api/$1 [P,L]

# Proxy WebSocket
RewriteRule ^socket.io/(.*)$ http://localhost:5000/socket.io/$1 [P,L]

# Serve React app
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]
```

### 6. Docker Deployment

**Dockerfile**:
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN npm install
RUN cd frontend && npm install

# Copy source code
COPY . .

# Build frontend
RUN cd frontend && npm run build

# Expose port
EXPOSE 5000

# Start server
CMD ["npm", "start"]
```

**docker-compose.yml**:
```yaml
version: '3.8'
services:
  ssh-monitor:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
    privileged: true  # Required for system monitoring
```

### 7. PM2 Process Manager

**ecosystem.config.js**:
```javascript
module.exports = {
  apps: [{
    name: 'ssh-monitor',
    script: 'backend/server.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    }
  }]
};
```

**Start with PM2**:
```bash
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## Environment Variables

### Backend (.env)
```env
PORT=5000
UPDATE_INTERVAL=3000
LOG_LEVEL=info
NODE_ENV=production
```

### Frontend (.env)
```env
VITE_BACKEND_URL=https://api.yourdomain.com
```

## Security Considerations

1. **HTTPS**: Always use HTTPS in production
2. **Firewall**: Restrict access to monitoring ports
3. **Authentication**: Consider adding basic auth or OAuth
4. **Rate Limiting**: Implement rate limiting for API endpoints
5. **CORS**: Configure CORS properly for your domain

## Monitoring & Logs

### Log Files
- Application logs: Check console output
- Nginx logs: `/var/log/nginx/access.log` and `/var/log/nginx/error.log`
- System logs: `/var/log/syslog`

### Health Checks
```bash
# Check if server is running
curl http://localhost:5000/api/health

# Check WebSocket connection
# Open browser console and look for connection messages
```

## Troubleshooting

### Common Issues

1. **WebSocket Connection Failed**:
   - Check if backend is running
   - Verify CORS settings
   - Check firewall rules
   - Ensure proper proxy configuration

2. **Static Files Not Loading**:
   - Verify build output in `frontend/dist`
   - Check web server configuration
   - Ensure proper file permissions

3. **API Requests Failing**:
   - Check proxy configuration
   - Verify backend URL configuration
   - Check network connectivity

4. **Permission Denied**:
   - Run with appropriate privileges
   - Check file permissions
   - Verify user has access to system commands

### Debug Commands

```bash
# Check if ports are open
netstat -tlnp | grep :5000

# Check process
ps aux | grep node

# Check logs
tail -f /var/log/nginx/error.log
```

## Performance Optimization

1. **Enable Gzip**: Configure web server to compress responses
2. **Caching**: Set appropriate cache headers for static assets
3. **CDN**: Use CDN for static assets if needed
4. **Load Balancing**: Use multiple backend instances for high availability

## Backup & Recovery

1. **Code Backup**: Regular git commits and pushes
2. **Configuration Backup**: Backup configuration files
3. **Database Backup**: If using persistent storage
4. **System Backup**: Regular system snapshots

## Updates

1. **Pull Latest Code**:
   ```bash
   git pull origin main
   ```

2. **Update Dependencies**:
   ```bash
   npm install
   cd frontend && npm install
   ```

3. **Rebuild and Restart**:
   ```bash
   npm run build
   pm2 restart ssh-monitor  # or restart your process manager
   ```
