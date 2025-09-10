# SSH Monitor System

A real-time SSH monitoring system built with Node.js backend and React frontend, featuring WebSocket communication for live updates.

## Features

- **Real-time SSH Connection Monitoring**: Track active SSH sessions, users, and their activities
- **System Resource Monitoring**: CPU and memory usage tracking (system-wide and per-user)
- **Port Forwarding Detection**: Monitor local and reverse SSH port forwarding sessions
- **Interactive Dashboard**: Modern React-based UI with charts and real-time updates
- **WebSocket Communication**: Live data streaming between backend and frontend
- **Process Monitoring**: Track user processes and resource consumption
- **Domain-Agnostic**: Works on any domain without hardcoded URLs

## System Requirements

- **Operating System**: Linux (tested on Ubuntu/CentOS)
- **Node.js**: Version 14 or higher
- **Privileges**: Root or elevated privileges for system monitoring
- **OpenSSH**: Standard SSH server installation

## Installation

### 1. Clone and Setup

```bash
git clone <repository-url>
cd ssh-monitor
npm run install-all
```

### 2. Backend Setup

```bash
cd backend
npm install
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

## Running the Application

### Development Mode

1. **Start Both Backend and Frontend** (recommended):
   ```bash
   npm run dev-all
   ```

2. **Or Start Separately**:
   - Backend: `npm run dev` or `node backend/server.js`
   - Frontend: `npm run frontend` or `cd frontend && npm run dev`

3. **Access the Dashboard**:
   - Frontend: http://localhost:5173 (Vite dev server)
   - Backend API: http://localhost:5000

### Production Mode

1. **Build the Frontend**:
   ```bash
   npm run build
   ```

2. **Start the Production Server**:
   ```bash
   npm start
   ```

3. **Access the Application**:
   - Application: http://localhost:5000 (or your domain)

## Domain Configuration

The system automatically detects the domain it's hosted on and connects to the backend on the same domain. This works for:

- **Same Domain**: Frontend and backend on same domain (e.g., `https://yourdomain.com`)
- **Subdomains**: Frontend on `app.yourdomain.com`, backend on `api.yourdomain.com`
- **Different Ports**: Frontend on port 80, backend on port 5000

### Custom Backend URL

To use a different backend URL, create a `.env` file in the frontend directory:

```bash
# frontend/.env
VITE_BACKEND_URL=https://api.yourdomain.com
```

Or set the environment variable when building:

```bash
VITE_BACKEND_URL=https://api.yourdomain.com npm run build
```

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
UPDATE_INTERVAL=3000
LOG_LEVEL=info
```

### Backend Configuration

The backend server can be configured by modifying `backend/server.js`:

- **Update Interval**: Change `this.updateInterval` (default: 3000ms)
- **Port**: Modify `PORT` variable (default: 5000)
- **CORS**: Update CORS settings for different origins

### Frontend Configuration

The frontend automatically configures itself based on the hosting domain. You can override this in `frontend/src/config.js`:

```javascript
export const config = {
  backendUrl: 'https://your-custom-backend-url.com',
  socketOptions: {
    transports: ['websocket', 'polling'],
    timeout: 20000,
    forceNew: true
  }
};
```

## Monitoring Capabilities

### SSH Connection Data
- Active SSH sessions and users
- Client IP addresses
- Session start times and duration
- Terminal information

### System Resources
- CPU usage (system-wide and per-user)
- Memory consumption
- System uptime
- Load averages

### Process Information
- User processes and commands
- CPU and memory usage per process
- Process counts per user

### Port Forwarding
- Local port forwarding sessions
- Reverse port forwarding
- Connection states and addresses

## API Endpoints

### WebSocket Events
- `ssh-data`: Real-time SSH monitoring data
- `connect`: Client connection established
- `disconnect`: Client disconnected

### HTTP Endpoints
- `GET /api/health`: Server health check
- `GET /api/ssh-data`: Get current SSH data (REST)

## Deployment Examples

### Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

## Security Considerations

⚠️ **Important Security Notes**:

1. **Privileged Access**: This application requires elevated privileges to read system information
2. **Network Security**: Ensure the monitoring system is only accessible from trusted networks
3. **Authentication**: Consider adding authentication for production deployments
4. **Firewall**: Configure firewall rules to restrict access to the monitoring ports
5. **HTTPS**: Use HTTPS in production to secure WebSocket connections

## Troubleshooting

### Common Issues

1. **Permission Denied**:
   ```bash
   sudo npm start
   ```

2. **Port Already in Use**:
   ```bash
   # Change port in package.json or use environment variable
   PORT=5001 npm start
   ```

3. **WebSocket Connection Failed**:
   - Check if backend is running
   - Verify CORS settings
   - Check firewall rules
   - Ensure both frontend and backend are on the same domain or configure custom backend URL

4. **No SSH Data**:
   - Ensure SSH server is running
   - Check if user has permission to read system logs
   - Verify system commands are available (`who`, `w`, `ss`)

5. **Domain Issues**:
   - Check browser console for connection errors
   - Verify the backend URL in `frontend/src/config.js`
   - Ensure CORS is properly configured for your domain

### Debug Mode

Enable debug logging:

```bash
DEBUG=ssh-monitor:* npm start
```

## Development

### Project Structure

```
ssh-monitor/
├── backend/
│   └── server.js          # Main backend server
├── frontend/              # React + Vite
│   ├── src/
│   │   ├── App.jsx        # Main React component
│   │   ├── main.jsx       # React entry point
│   │   ├── config.js      # Configuration
│   │   └── index.css      # Styles
│   ├── vite.config.js     # Vite configuration with proxy
│   └── package.json
├── package.json           # Root package.json
└── README.md
```

### Adding New Features

1. **Backend**: Modify `backend/server.js` to add new monitoring functions
2. **Frontend**: Update `frontend/src/App.jsx` to display new data
3. **WebSocket**: Add new events in both backend and frontend

## License

MIT License - see LICENSE file for details

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review system requirements and permissions