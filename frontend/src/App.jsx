import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import config from './config';
import { 
  Users, 
  Activity, 
  Cpu, 
  HardDrive, 
  Wifi, 
  Clock,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const App = () => {
  const [sshData, setSshData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);

  useEffect(() => {
    // Initialize socket connection using config
    console.log('Connecting to backend at:', config.backendUrl);
    const newSocket = io(config.backendUrl, config.socketOptions);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to server at:', config.backendUrl);
      setIsConnected(true);
      setError(null);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    newSocket.on('ssh-data', (data) => {
      setSshData(data);
      setError(null);
      
      // Store historical data for charts (keep last 20 entries)
      setHistoricalData(prev => {
        const newData = [...prev, {
          timestamp: new Date(data.timestamp).toLocaleTimeString(),
          connections: data.summary.totalConnections,
          users: data.summary.activeUsers,
          cpu: data.systemResources.cpu.usage,
          memory: data.systemResources.memory.percentage
        }];
        return newData.slice(-20);
      });
    });

    newSocket.on('connect_error', (err) => {
      console.error('Connection error:', err);
      setError(`Failed to connect to server at ${config.backendUrl}. Make sure the backend is running.`);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const formatDuration = (loginTime) => {
    // This is a simplified duration calculation
    // In a real implementation, you'd parse the actual login time
    return 'Active';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online': return '#4ade80';
      case 'warning': return '#f59e0b';
      case 'error': return '#ef4444';
      default: return '#6b7280';
    }
  };

  if (error) {
    return (
      <div className="container">
        <div className="error">
          <AlertCircle size={20} style={{ marginRight: '10px', verticalAlign: 'middle' }} />
          {error}
        </div>
      </div>
    );
  }

  if (!sshData) {
    return (
      <div className="container">
        <div className="loading">
          <Activity className="animate-spin" size={24} style={{ marginRight: '10px' }} />
          Loading SSH monitoring data...
        </div>
      </div>
    );
  }

  const { sshUsers, processInfo, portForwarding, systemResources, userResources, summary } = sshData;

  // Prepare data for charts
  const cpuData = historicalData.map(item => ({
    time: item.timestamp,
    cpu: item.cpu
  }));

  const memoryData = historicalData.map(item => ({
    time: item.timestamp,
    memory: item.memory
  }));

  const userDistribution = userResources.map(user => ({
    name: user.username,
    value: user.cpu
  }));

  return (
    <div className="container">
      {/* Header */}
      <div className="header">
        <h1>
          <Users size={32} style={{ marginRight: '15px', verticalAlign: 'middle' }} />
          SSH Monitor Dashboard
        </h1>
        <p>
          <span className={`status-indicator ${isConnected ? 'status-online' : 'status-offline'}`}></span>
          {isConnected ? 'Connected' : 'Disconnected'} • 
          Last updated: {new Date(sshData.timestamp).toLocaleString()}
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid">
        <div className="card">
          <h3><Users size={20} /> Active Connections</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-value">{summary.totalConnections}</div>
              <div className="stat-label">Total Sessions</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{summary.activeUsers}</div>
              <div className="stat-label">Unique Users</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{portForwarding.length}</div>
              <div className="stat-label">Port Forwards</div>
            </div>
          </div>
        </div>

        <div className="card">
          <h3><Cpu size={20} /> System Resources</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-value">{systemResources.cpu.usage}%</div>
              <div className="stat-label">CPU Usage</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${systemResources.cpu.usage}%` }}
                ></div>
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{systemResources.memory.percentage}%</div>
              <div className="stat-label">Memory Usage</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${systemResources.memory.percentage}%` }}
                ></div>
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{Math.round(systemResources.uptime / 3600)}h</div>
              <div className="stat-label">Uptime</div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid">
        <div className="card">
          <h3><Activity size={20} /> CPU Usage Over Time</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cpuData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="cpu" stroke="#667eea" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3><HardDrive size={20} /> Memory Usage Over Time</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={memoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="memory" stroke="#764ba2" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* User Resource Distribution */}
      {userResources.length > 0 && (
        <div className="card">
          <h3><Users size={20} /> User CPU Usage Distribution</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={userDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {userDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getStatusColor('online')} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* SSH Users Table */}
      <div className="card">
        <h3><Users size={20} /> Connected SSH Users</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Terminal</th>
                <th>IP Address</th>
                <th>Login Time</th>
                <th>Status</th>
                <th>CPU %</th>
                <th>Memory %</th>
                <th>Processes</th>
              </tr>
            </thead>
            <tbody>
              {sshUsers.map((user, index) => {
                const userStats = userResources.find(u => u.username === user.username);
                return (
                  <tr key={index}>
                    <td><strong>{user.username}</strong></td>
                    <td>{user.terminal}</td>
                    <td>{user.ip}</td>
                    <td>{user.loginTime}</td>
                    <td>
                      <span className="badge badge-success">
                        <CheckCircle size={12} style={{ marginRight: '4px' }} />
                        Active
                      </span>
                    </td>
                    <td>{userStats ? userStats.cpu : 'N/A'}</td>
                    <td>{userStats ? userStats.memory : 'N/A'}</td>
                    <td>{userStats ? userStats.processCount : 'N/A'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Process Information */}
      <div className="card">
        <h3><Activity size={20} /> Process Information</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>TTY</th>
                <th>From</th>
                <th>Login</th>
                <th>Idle</th>
                <th>JCPU</th>
                <th>PCPU</th>
                <th>What</th>
              </tr>
            </thead>
            <tbody>
              {processInfo.map((process, index) => (
                <tr key={index}>
                  <td><strong>{process.user}</strong></td>
                  <td>{process.tty}</td>
                  <td>{process.from}</td>
                  <td>{process.login}</td>
                  <td>{process.idle}</td>
                  <td>{process.jcpu}</td>
                  <td>{process.pcpu}</td>
                  <td>{process.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Port Forwarding */}
      {portForwarding.length > 0 && (
        <div className="card">
          <h3><Wifi size={20} /> Port Forwarding Sessions</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>State</th>
                  <th>Local Address</th>
                  <th>Peer Address</th>
                  <th>Process</th>
                </tr>
              </thead>
              <tbody>
                {portForwarding.map((forward, index) => (
                  <tr key={index}>
                    <td>
                      <span className="badge badge-info">{forward.state}</span>
                    </td>
                    <td>{forward.local}</td>
                    <td>{forward.peer}</td>
                    <td>{forward.process}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;