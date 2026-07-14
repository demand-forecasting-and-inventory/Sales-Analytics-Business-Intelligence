/**
 * API utility — fetch wrapper with error handling
 */
const API = {
  baseUrl: '',

  async get(endpoint) {
    try {
      const res = await fetch(`${this.baseUrl}${endpoint}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.error(`API GET ${endpoint}:`, err);
      return null;
    }
  },

  async post(endpoint, body) {
    try {
      const res = await fetch(`${this.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.error(`API POST ${endpoint}:`, err);
      return null;
    }
  },

  download(endpoint, filename) {
    const a = document.createElement('a');
    a.href = `${this.baseUrl}${endpoint}`;
    a.download = filename || 'download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};
