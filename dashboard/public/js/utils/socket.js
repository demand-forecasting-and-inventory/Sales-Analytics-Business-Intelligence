/**
 * Socket.io client wrapper
 */
const WS = {
  socket: null,
  listeners: {},

  connect() {
    this.socket = io();

    this.socket.on('connect', () => {
      console.log('🔌 WebSocket connected');
      const indicator = document.getElementById('ws-status');
      if (indicator) {
        indicator.classList.remove('bg-red-500');
        indicator.classList.add('bg-accent-green');
      }
    });

    this.socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      const indicator = document.getElementById('ws-status');
      if (indicator) {
        indicator.classList.remove('bg-accent-green');
        indicator.classList.add('bg-red-500');
      }
    });

    this.socket.on('connected', (data) => {
      console.log('✅', data.message);
    });

    return this;
  },

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
    // Store for reconnection
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
    return this;
  },

  emit(event, data) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
    return this;
  },

  off(event) {
    if (this.socket) {
      this.socket.off(event);
    }
    delete this.listeners[event];
    return this;
  }
};
