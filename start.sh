#!/bin/bash

# SSH Monitor System Startup Script

echo "🚀 Starting SSH Monitor System..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 14 or higher."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 14 ]; then
    echo "❌ Node.js version 14 or higher is required. Current version: $(node -v)"
    exit 1
fi

# Check if running as root (recommended for system monitoring)
if [ "$EUID" -ne 0 ]; then
    echo "⚠️  Warning: Not running as root. Some system monitoring features may not work properly."
    echo "   Consider running with: sudo ./start.sh"
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    cd frontend && npm install && cd ..
fi

# Build frontend for production
echo "🔨 Building frontend..."
cd frontend && npm run build && cd ..

# Start the server
echo "🌟 Starting SSH Monitor server..."
echo "   Backend: http://localhost:5000"
echo "   Frontend: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

node backend/server.js
