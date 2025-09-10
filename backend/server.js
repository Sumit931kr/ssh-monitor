const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { exec } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from Vite build
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// SSH Monitoring Functions
class SSHMonitor {
  constructor() {
    this.updateInterval = 3000; // 3 seconds
    this.isMonitoring = false;
  }

  // Execute shell command and return promise
  execCommand(command) {
    return new Promise((resolve, reject) => {
      exec(command, { timeout: 5000 }, (error, stdout, stderr) => {
        if (error) {
          console.error(`Error executing command: ${command}`, error);
          reject(error);
        } else {
          resolve(stdout.trim());
        }
      });
    });
  }

  // Get currently connected SSH users
  async getSSHUsers() {
    try {
      const whoOutput = await this.execCommand('who');
      const users = [];
      
      if (whoOutput) {
        const lines = whoOutput.split('\n');
        for (const line of lines) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 4) {
            users.push({
              username: parts[0],
              terminal: parts[1],
              loginTime: parts[2] + ' ' + parts[3],
              ip: parts[4] || 'local'
            });
          }
        }
      }
      
      return users;
    } catch (error) {
      console.error('Error getting SSH users:', error);
      return [];
    }
  }

  // Get detailed process information
  async getProcessInfo() {
    try {
      const wOutput = await this.execCommand('w');
      const processes = [];
      
      if (wOutput) {
        const lines = wOutput.split('\n');
        // Skip header lines
        for (let i = 2; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line) {
            const parts = line.split(/\s+/);
            if (parts.length >= 8) {
              processes.push({
                user: parts[0],
                tty: parts[1],
                from: parts[2],
                login: parts[3],
                idle: parts[4],
                jcpu: parts[5],
                pcpu: parts[6],
                what: parts.slice(7).join(' ')
              });
            }
          }
        }
      }
      
      return processes;
    } catch (error) {
      console.error('Error getting process info:', error);
      return [];
    }
  }

  // Get port forwarding information
  async getPortForwarding() {
    try {
      const ssOutput = await this.execCommand('ss -tuln | grep :22');
      const forwards = [];
      
      if (ssOutput) {
        const lines = ssOutput.split('\n');
        for (const line of lines) {
          if (line.includes(':22')) {
            const parts = line.trim().split(/\s+/);
            forwards.push({
              state: parts[0],
              local: parts[3],
              peer: parts[4] || 'N/A',
              process: parts[5] || 'N/A'
            });
          }
        }
      }
      
      return forwards;
    } catch (error) {
      console.error('Error getting port forwarding info:', error);
      return [];
    }
  }

  // Get system resource usage
  async getSystemResources() {
    try {
      const cpuUsage = await this.getCPUUsage();
      const memoryUsage = await this.getMemoryUsage();
      
      return {
        cpu: cpuUsage,
        memory: memoryUsage,
        uptime: os.uptime(),
        loadAverage: os.loadavg()
      };
    } catch (error) {
      console.error('Error getting system resources:', error);
      return {
        cpu: { usage: 0 },
        memory: { used: 0, total: 0, percentage: 0 },
        uptime: 0,
        loadAverage: [0, 0, 0]
      };
    }
  }

  // Get CPU usage
  async getCPUUsage() {
    return new Promise((resolve) => {
      const startMeasure = process.cpuUsage();
      const startTime = Date.now();
      
      setTimeout(() => {
        const endMeasure = process.cpuUsage(startMeasure);
        const endTime = Date.now();
        
        const cpuTime = (endMeasure.user + endMeasure.system) / 1000; // Convert to milliseconds
        const totalTime = endTime - startTime;
        const cpuUsage = (cpuTime / totalTime) * 100;
        
        resolve({ usage: Math.round(cpuUsage * 100) / 100 });
      }, 100);
    });
  }

  // Get memory usage
  async getMemoryUsage() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const percentage = (usedMem / totalMem) * 100;
    
    return {
      used: Math.round(usedMem / 1024 / 1024), // MB
      total: Math.round(totalMem / 1024 / 1024), // MB
      percentage: Math.round(percentage * 100) / 100
    };
  }

  // Get per-user resource usage
  async getUserResourceUsage() {
    try {
      const users = await this.getSSHUsers();
      const userStats = [];
      
      for (const user of users) {
        try {
          // Get processes for this user
          const psOutput = await this.execCommand(`ps -u ${user.username} -o pid,pcpu,pmem,cmd --no-headers`);
          let totalCpu = 0;
          let totalMem = 0;
          let processCount = 0;
          
          if (psOutput) {
            const lines = psOutput.split('\n');
            for (const line of lines) {
              const parts = line.trim().split(/\s+/);
              if (parts.length >= 4) {
                totalCpu += parseFloat(parts[1]) || 0;
                totalMem += parseFloat(parts[2]) || 0;
                processCount++;
              }
            }
          }
          
          userStats.push({
            username: user.username,
            cpu: Math.round(totalCpu * 100) / 100,
            memory: Math.round(totalMem * 100) / 100,
            processCount: processCount
          });
        } catch (error) {
          console.error(`Error getting stats for user ${user.username}:`, error);
        }
      }
      
      return userStats;
    } catch (error) {
      console.error('Error getting user resource usage:', error);
      return [];
    }
  }

  // Main monitoring function
  async getMonitoringData() {
    try {
      const [sshUsers, processInfo, portForwarding, systemResources, userResources] = await Promise.all([
        this.getSSHUsers(),
        this.getProcessInfo(),
        this.getPortForwarding(),
        this.getSystemResources(),
        this.getUserResourceUsage()
      ]);

      return {
        timestamp: new Date().toISOString(),
        sshUsers,
        processInfo,
        portForwarding,
        systemResources,
        userResources,
        summary: {
          totalConnections: sshUsers.length,
          activeUsers: [...new Set(sshUsers.map(u => u.username))].length
        }
      };
    } catch (error) {
      console.error('Error getting monitoring data:', error);
      return {
        timestamp: new Date().toISOString(),
        sshUsers: [],
        processInfo: [],
        portForwarding: [],
        systemResources: { cpu: { usage: 0 }, memory: { used: 0, total: 0, percentage: 0 } },
        userResources: [],
        summary: { totalConnections: 0, activeUsers: 0 }
      };
    }
  }

  // Start monitoring
  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    console.log('Starting SSH monitoring...');
    
    const monitor = async () => {
      if (this.isMonitoring) {
        try {
          const data = await this.getMonitoringData();
          io.emit('ssh-data', data);
        } catch (error) {
          console.error('Monitoring error:', error);
        }
        
        setTimeout(monitor, this.updateInterval);
      }
    };
    
    monitor();
  }

  // Stop monitoring
  stopMonitoring() {
    this.isMonitoring = false;
    console.log('Stopped SSH monitoring');
  }
}

// Initialize SSH monitor
const sshMonitor = new SSHMonitor();

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Send initial data
  sshMonitor.getMonitoringData().then(data => {
    socket.emit('ssh-data', data);
  });
  
  // Start monitoring if not already running
  if (!sshMonitor.isMonitoring) {
    sshMonitor.startMonitoring();
  }
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/ssh-data', async (req, res) => {
  try {
    const data = await sshMonitor.getMonitoringData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get SSH data' });
  }
});

// Serve Vite app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Start server
server.listen(PORT, () => {
  console.log(`SSH Monitor server running on port ${PORT}`);
  console.log(`Frontend will be available at http://localhost:${PORT}`);
});
