// Configuration for the SSH Monitor frontend
export const config = {
  // Backend URL - will use same domain as frontend if not specified
  backendUrl: import.meta.env.VITE_BACKEND_URL || window.location.origin,
  
  // WebSocket connection options
  socketOptions: {
    transports: ['websocket', 'polling'],
    timeout: 20000,
    forceNew: true
  }
};

// Debug logging
console.log('Config loaded:');
console.log('VITE_BACKEND_URL:', import.meta.env.VITE_BACKEND_URL);
console.log('window.location.origin:', window.location.origin);
console.log('Final backendUrl:', config.backendUrl);

export default config;