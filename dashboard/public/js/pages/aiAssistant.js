/**
 * 🤖 Generative AI Assistant Page — Custom data uploader and RAG chat interface
 */
const AIAssistantPage = {
  history: [],
  isUploading: false,
  customDataLoaded: false,
  isRecording: false,
  recognition: null,

  render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter">' + this._build() + '</div>';

    this._bindEvents();

    // Initial greeting if no history
    if (this.history.length === 0) {
      this._appendMessage('assistant', 'Hello! I am your AI Data Assistant powered by Llama 3. I am currently connected to your live dashboard data. You can ask me questions about it, or upload a custom CSV dataset to chat with instead!');
    } else {
      // Re-render history
      this.history.forEach(m => this._appendMessage(m.role, m.content, null, false));
    }
  },

  _build() {
    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Generative AI Assistant</h1>
        <p class="text-gray-400 text-sm">Chat with your live BI metrics or upload custom data for RAG-powered analysis</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[700px]">
        
        <!-- Left Panel: Uploader & Status -->
        <div class="lg:col-span-1 space-y-6 flex flex-col">
          <!-- Uploader Box -->
          <div class="glass-card p-6 flex flex-col items-center justify-center border-2 border-dashed border-white/20 rounded-2xl hover:border-accent-blue/50 transition-colors relative" id="drop-zone">
            <input type="file" id="file-input" accept=".csv" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" title="Upload a CSV dataset">
            
            <div class="text-4xl mb-3">📁</div>
            <h3 class="text-white font-bold text-lg mb-1">Upload Custom Data</h3>
            <p class="text-gray-400 text-xs text-center px-4">Drag and drop a CSV file here, or click to browse.</p>
            
            <div id="upload-overlay" class="absolute inset-0 bg-surface-800/90 rounded-2xl flex flex-col items-center justify-center opacity-0 pointer-events-none transition-opacity">
              <div class="loading-spinner mb-2"></div>
              <span class="text-accent-blue text-xs font-bold">Processing Context...</span>
            </div>
          </div>

          <!-- Active Context Status -->
          <div class="glass-card p-5 flex-1 flex flex-col">
            <h3 class="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Active RAG Context</h3>
            
            <div id="context-default" class="${this.customDataLoaded ? 'hidden' : 'block'} space-y-3">
              <div class="flex items-center gap-3 p-3 rounded-xl bg-surface-700/50 border border-white/5">
                <span class="text-xl">📊</span>
                <div>
                  <p class="text-sm font-semibold text-white">Live BI Dashboard</p>
                  <p class="text-[10px] text-accent-green">Default Context Active</p>
                </div>
              </div>
              <p class="text-xs text-gray-400 leading-relaxed">
                The AI is currently utilizing your live KPIs, product leaderboard, and machine learning predictions as its knowledge base.
              </p>
            </div>

            <div id="context-custom" class="${this.customDataLoaded ? 'block' : 'hidden'} space-y-3">
              <div class="flex items-center gap-3 p-3 rounded-xl bg-accent-blue/10 border border-accent-blue/30">
                <span class="text-xl">📄</span>
                <div>
                  <p class="text-sm font-semibold text-white">Custom Uploaded CSV</p>
                  <p class="text-[10px] text-accent-cyan">Custom Context Active</p>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2 mt-2">
                <div class="bg-surface-900 rounded p-2 text-center border border-white/5">
                  <span class="block text-[10px] text-gray-500">Rows</span>
                  <span class="text-white font-bold text-xs" id="custom-rows">—</span>
                </div>
                <div class="bg-surface-900 rounded p-2 text-center border border-white/5">
                  <span class="block text-[10px] text-gray-500">Columns</span>
                  <span class="text-white font-bold text-xs" id="custom-cols">—</span>
                </div>
              </div>
              <p class="text-xs text-gray-400 mt-2 leading-relaxed">
                The AI is now strictly answering questions based on the schema and sample data of this uploaded file.
              </p>
            </div>
          </div>
        </div>

        <!-- Right Panel: Chat Interface -->
        <div class="lg:col-span-2 glass-card rounded-2xl flex flex-col overflow-hidden border border-white/10 shadow-2xl relative">
          <!-- Header -->
          <div class="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-surface-800/80">
            <div class="flex items-center gap-3">
              <span class="text-2xl">🤖</span>
              <div>
                <h3 class="text-base font-bold text-white">Llama 3 Analyst</h3>
                <p class="text-[11px] text-accent-green flex items-center gap-1">
                  <span class="w-2 h-2 rounded-full bg-accent-green animate-pulse"></span>
                  RAG Pipeline Active
                </p>
              </div>
            </div>
          </div>

          <!-- Messages -->
          <div id="ai-chat-messages" class="flex-1 overflow-y-auto p-5 flex flex-col gap-2"></div>

          <!-- Input Area -->
          <div class="p-4 bg-surface-800/90 border-t border-white/10">
            <div class="flex items-center gap-3 bg-surface-900 rounded-xl p-2 border border-white/10 focus-within:border-accent-blue/50 transition">
              <input type="text" id="ai-chat-input" placeholder="Ask a question about the active context..." class="flex-1 bg-transparent border-none outline-none text-sm px-3 text-white placeholder-gray-500">
              <button id="ai-chat-mic" class="w-10 h-10 rounded-lg bg-surface-700 hover:bg-surface-600 flex items-center justify-center transition" title="Voice to SQL">
                <span class="text-white text-sm">🎤</span>
              </button>
              <button id="ai-chat-send" class="w-10 h-10 rounded-lg bg-accent-blue hover:bg-blue-600 flex items-center justify-center transition shadow-lg shadow-blue-500/20">
                <span class="text-white text-sm">▲</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  _bindEvents() {
    const input = document.getElementById('ai-chat-input');
    const sendBtn = document.getElementById('ai-chat-send');
    const micBtn = document.getElementById('ai-chat-mic');
    const fileInput = document.getElementById('file-input');

    if (sendBtn) sendBtn.addEventListener('click', () => this.sendMessage());
    if (micBtn) micBtn.addEventListener('click', () => this.toggleSpeechRecognition());
    if (input) input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });

    if (fileInput) {
      fileInput.addEventListener('change', (e) => this._handleFileUpload(e.target.files[0]));
    }
  },

  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.isRecording = true;
      const micBtn = document.getElementById('ai-chat-mic');
      if (micBtn) {
        micBtn.classList.add('animate-pulse', 'bg-accent-red');
        micBtn.classList.remove('bg-surface-700', 'hover:bg-surface-600');
      }
    };

    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const input = document.getElementById('ai-chat-input');
      if (input) {
        input.value = transcript;
        this.sendMessage();
      }
    };

    this.recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      this._stopRecordingUI();
    };

    this.recognition.onend = () => {
      this._stopRecordingUI();
    };
  },

  _stopRecordingUI() {
    this.isRecording = false;
    const micBtn = document.getElementById('ai-chat-mic');
    if (micBtn) {
      micBtn.classList.remove('animate-pulse', 'bg-accent-red');
      micBtn.classList.add('bg-surface-700', 'hover:bg-surface-600');
    }
  },

  toggleSpeechRecognition() {
    if (!this.recognition) {
      this.initSpeechRecognition();
    }
    
    if (!this.recognition) {
      alert("Speech recognition is not supported in your browser.");
      return;
    }

    if (this.isRecording) {
      this.recognition.stop();
    } else {
      this.recognition.start();
    }
  },

  async _handleFileUpload(file) {
    if (!file) return;
    
    // UI Loading state
    const overlay = document.getElementById('upload-overlay');
    if (overlay) overlay.classList.remove('opacity-0');

    try {
      const text = await file.text();
      const res = await fetch('/api/llm/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'text/csv' },
        body: text
      });
      const data = await res.json();

      if (data.success) {
        this.customDataLoaded = true;
        document.getElementById('context-default')?.classList.add('hidden');
        document.getElementById('context-custom')?.classList.remove('hidden');
        document.getElementById('custom-rows').textContent = data.rows.toLocaleString();
        document.getElementById('custom-cols').textContent = data.columns.toLocaleString();
        
        // Let the AI announce it
        this._appendMessage('assistant', `✅ Successfully loaded **${file.name}**! I now have access to its schema (${data.columns} columns) and sample data. What would you like to know about it?`, null, true);
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      this._appendMessage('assistant', `❌ Error processing file: ${err.message}`, null, true);
    } finally {
      if (overlay) overlay.classList.add('opacity-0');
      // Reset input so the same file can be uploaded again if needed
      document.getElementById('file-input').value = '';
    }
  },

  async sendMessage() {
    const input = document.getElementById('ai-chat-input');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    this._appendMessage('user', text, null, true);
    
    // Loading indicator
    const loadingId = 'loading-' + Date.now();
    this._appendMessage('assistant', '<div class="flex gap-1 py-1"><div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div><div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.1s"></div><div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></div></div>', loadingId, false);

    try {
      const payload = {
        message: text,
        history: this.history
      };

      const res = await fetch('/api/llm/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      document.getElementById(loadingId)?.remove();

      if (data.error) {
        this._appendMessage('assistant', `⚠️ Error: ${data.error}`, null, true);
      } else {
        this._appendMessage('assistant', data.response, null, true);
      }
    } catch (err) {
      document.getElementById(loadingId)?.remove();
      this._appendMessage('assistant', '⚠️ Network error communicating with the AI service.', null, true);
    }
  },

  _appendMessage(role, text, id = null, saveHistory = true) {
    const messagesDiv = document.getElementById('ai-chat-messages');
    if (!messagesDiv) return;

    if (saveHistory && !id) {
      this.history.push({ role, content: text });
      // Keep recent 10 to avoid token limits blowing up
      if (this.history.length > 10) this.history = this.history.slice(-10);
    }

    const div = document.createElement('div');
    if (id) div.id = id;
    div.className = `flex ${role === 'user' ? 'justify-end' : 'justify-start'} mb-3`;
    
    const bubble = document.createElement('div');
    bubble.className = `max-w-[80%] rounded-2xl px-5 py-3 text-[13px] leading-relaxed ${
      role === 'user' 
        ? 'bg-accent-blue text-white rounded-br-none shadow-md shadow-blue-500/10' 
        : 'bg-surface-700/80 text-gray-200 border border-white/10 rounded-bl-none'
    }`;
    
    // Render markdown-like bold
    const formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>');
    
    bubble.innerHTML = formattedText;
    div.appendChild(bubble);
    messagesDiv.appendChild(div);
    
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }
};
