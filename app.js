/* =========================================
   MiniMind v2.0 – App Logic
   Auth + Chat History + Google Sign-in
   ========================================= */

// ============ STATE ============
let API_KEY = localStorage.getItem('minimind_api_key') || '';
let demoMode = false;
let currentCategory = null;
let chatHistory = [];           // current session messages for API
let currentSessionId = null;    // active chat session ID
let currentUser = null;         // { name, email, avatar, uid }
let isLoading = false;
let sidebarOpen = true;

// ============ CATEGORIES ============
const CATEGORIES = [
  { id:'health', emoji:'🏥', title:'Health & Medicine', desc:'Symptoms, treatments & wellness', count:'200+ topics',
    systemPrompt:`You are a knowledgeable medical assistant. Provide clear health information, suggest lifestyle tips, and always recommend consulting a qualified doctor for diagnosis. Format with bullet points and bold warnings.`,
    suggestions:['What causes persistent headaches?','How to lower blood pressure naturally?','Signs of diabetes to watch for','Best foods for immune health'] },
  { id:'legal', emoji:'⚖️', title:'Legal Advice', desc:'Rights, contracts & legal processes', count:'150+ topics',
    systemPrompt:`You are a legal advisor. Explain legal concepts in plain language, outline rights and options. Always note this is informational and recommend a licensed attorney for serious matters.`,
    suggestions:['My landlord won\'t fix issues — rights?','How to handle workplace discrimination?','What happens in small claims court?','How to write a binding contract?'] },
  { id:'finance', emoji:'💰', title:'Finance & Money', desc:'Budgeting, investing & planning', count:'180+ topics',
    systemPrompt:`You are a certified financial advisor. Provide practical money advice with examples and calculations. Recommend a CFP for personalized investment advice.`,
    suggestions:['How to get out of debt fast?','Best way to start investing?','How to create a monthly budget?','Should I buy or rent a house?'] },
  { id:'tech', emoji:'💻', title:'Tech Support', desc:'Devices, software & bugs', count:'300+ topics',
    systemPrompt:`You are an expert tech support engineer. Diagnose problems systematically, give step-by-step solutions. Use code blocks for commands.`,
    suggestions:['My PC is very slow, how to fix?','How to recover deleted files?','Why is my WiFi slow?','How to protect from hackers?'] },
  { id:'education', emoji:'🎓', title:'Education', desc:'Homework, study tips & learning', count:'250+ topics',
    systemPrompt:`You are an expert tutor covering all subjects. Explain concepts clearly with examples. Cover math, science, history, literature and more.`,
    suggestions:['Explain photosynthesis simply','Help me solve quadratic equations','How to write a great essay?','Best study techniques for exams?'] },
  { id:'mental-health', emoji:'🧠', title:'Mental Health', desc:'Stress, anxiety & emotional wellbeing', count:'100+ topics',
    systemPrompt:`You are a compassionate mental health counselor. Provide empathetic support, coping strategies using CBT/mindfulness. Always recommend professional help for serious issues.`,
    suggestions:['How to manage anxiety?','I\'m very stressed, what can I do?','Tips for better sleep','How to stay motivated?'] },
  { id:'agriculture', emoji:'🌾', title:'Agriculture', desc:'Crops, pests, soil & farming', count:'120+ topics',
    systemPrompt:`You are an agricultural consultant. Provide practical farming advice on crops, pest management, soil health, and sustainable agriculture.`,
    suggestions:['My crop leaves are yellow, why?','Best organic pesticides?','How to improve soil fertility?','When to plant tomatoes?'] },
  { id:'home', emoji:'🏠', title:'Home & DIY', desc:'Repairs, plumbing & maintenance', count:'160+ topics',
    systemPrompt:`You are a skilled handyman and home improvement expert. Give safe, step-by-step instructions. Emphasize safety for electrical work.`,
    suggestions:['How to fix a leaking faucet?','Circuit breaker keeps tripping?','How to paint a room?','How to unclog a drain?'] },
  { id:'career', emoji:'💼', title:'Career & Work', desc:'Jobs, interviews & workplace issues', count:'140+ topics',
    systemPrompt:`You are an expert career counselor. Help with resumes, interview prep, salary negotiation, career growth and workplace conflicts.`,
    suggestions:['How to write a standout resume?','Common interview questions?','How to negotiate salary?','How to switch careers?'] },
  { id:'general', emoji:'🌍', title:'General AI', desc:'Any question, any topic', count:'Unlimited',
    systemPrompt:`You are MiniMind, a highly intelligent assistant with broad expertise. Provide thoughtful, accurate, well-structured answers on any topic.`,
    suggestions:['Explain quantum computing simply','Biggest problems facing humanity?','How does the stock market work?','Tips for a happy life?'] }
];

// ============ SAVED CHAT SESSIONS ============
function getSessions() {
  const uid = currentUser?.uid || 'guest';
  return JSON.parse(localStorage.getItem(`minimind_sessions_${uid}`) || '[]');
}
function saveSessions(sessions) {
  const uid = currentUser?.uid || 'guest';
  localStorage.setItem(`minimind_sessions_${uid}`, JSON.stringify(sessions));
}
function saveCurrentSession(title, messages) {
  if (!currentSessionId) return;
  const sessions = getSessions();
  const idx = sessions.findIndex(s => s.id === currentSessionId);
  const session = {
    id: currentSessionId,
    title: title || 'Chat',
    emoji: currentCategory?.emoji || '💬',
    category: currentCategory?.id || 'general',
    messages,
    updatedAt: Date.now()
  };
  if (idx >= 0) sessions[idx] = session;
  else sessions.unshift(session);
  saveSessions(sessions.slice(0, 50)); // keep max 50
  renderHistoryList();
}
function deleteSession(id) {
  const sessions = getSessions().filter(s => s.id !== id);
  saveSessions(sessions);
  if (currentSessionId === id) newChat();
  else renderHistoryList();
}
function loadSession(id) {
  const session = getSessions().find(s => s.id === id);
  if (!session) return;
  currentCategory = CATEGORIES.find(c => c.id === session.category) || CATEGORIES[CATEGORIES.length - 1];
  currentSessionId = id;
  chatHistory = session.messages.map(m => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] }));

  document.getElementById('home-screen').classList.add('hidden');
  document.getElementById('chat-screen').classList.remove('hidden');
  updateCategoryBadge();

  const area = document.getElementById('messages-area');
  area.innerHTML = '';
  session.messages.forEach(m => addMessageToDOM(m.role, m.text, m.time));
  area.scrollTop = area.scrollHeight;
  document.getElementById('suggestions-row').innerHTML = '';
  renderHistoryList();

  if (window.innerWidth <= 768) closeSidebarMobile();
}
function renderHistoryList() {
  const list = document.getElementById('history-list');
  const sessions = getSessions();
  if (!sessions.length) {
    list.innerHTML = '<div class="no-history">No chats yet.<br/>Start a conversation!</div>';
    return;
  }
  list.innerHTML = sessions.map(s => `
    <div class="history-item ${s.id === currentSessionId ? 'active' : ''}" onclick="loadSession('${s.id}')" id="hist-${s.id}">
      <span class="hist-emoji">${s.emoji}</span>
      <div class="hist-text">
        <div class="hist-title">${escapeHtml(s.title)}</div>
        <div class="hist-meta">${timeAgo(s.updatedAt)}</div>
      </div>
      <button class="hist-delete" onclick="event.stopPropagation();deleteSession('${s.id}')" title="Delete">✕</button>
    </div>
  `).join('');
}

// ============ AUTH ============
function init() {
  loadSavedAccent();
  renderCategories();

  // Check existing login
  const saved = localStorage.getItem('minimind_user');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
      enterApp();
      return;
    } catch(e) {}
  }

  // Show auth screen
  showAuthScreen();
}

function showAuthScreen() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');
}

function showLogin() {
  document.getElementById('login-form').classList.remove('hidden');
  document.getElementById('signup-form').classList.add('hidden');
}
function showSignup() {
  document.getElementById('signup-form').classList.remove('hidden');
  document.getElementById('login-form').classList.add('hidden');
}
function showForgot() {
  showToast('Password recovery: check your email (feature coming soon)', 'info');
}

function loginWithEmail() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) { showToast('Please enter email and password', 'error'); return; }
  if (!isValidEmail(email)) { showToast('Please enter a valid email address', 'error'); return; }
  if (password.length < 6) { showToast('Password must be at least 6 characters', 'error'); return; }

  // Check stored users
  const users = JSON.parse(localStorage.getItem('minimind_users') || '{}');
  const user = users[email];
  if (!user) { showToast('No account found. Please sign up!', 'error'); return; }
  if (user.password !== btoa(password)) { showToast('Incorrect password', 'error'); return; }

  currentUser = { uid: email, name: user.name, email, avatar: user.avatar || null };
  localStorage.setItem('minimind_user', JSON.stringify(currentUser));
  enterApp();
  showToast(`👋 Welcome back, ${user.name}!`, 'success');
}

function registerWithEmail() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  if (!name) { showToast('Please enter your name', 'error'); return; }
  if (!email || !isValidEmail(email)) { showToast('Please enter a valid email', 'error'); return; }
  if (password.length < 6) { showToast('Password must be at least 6 characters', 'error'); return; }

  const users = JSON.parse(localStorage.getItem('minimind_users') || '{}');
  if (users[email]) { showToast('Account already exists. Please sign in!', 'error'); return; }

  users[email] = { name, password: btoa(password), avatar: null, createdAt: Date.now() };
  localStorage.setItem('minimind_users', JSON.stringify(users));

  currentUser = { uid: email, name, email, avatar: null };
  localStorage.setItem('minimind_user', JSON.stringify(currentUser));
  enterApp();
  showToast(`🎉 Account created! Welcome, ${name}!`, 'success');
}

function continueAsGuest() {
  demoMode = true;
  currentUser = { uid: 'guest', name: 'Guest', email: 'Demo Mode', avatar: null };
  enterApp();
  showToast('⚡ Demo mode. Enter Gemini API key for full power.', 'info');
}

// Google Sign-In using Google Identity Services
function signInWithGoogle() {
  // Try to use GIS if loaded
  if (window.google?.accounts?.id) {
    // GIS One-Tap not ideal for button click; use accounts.oauth2 or prompt
    showToast('Opening Google Sign-In...', 'info');
    google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        googleFallbackPopup();
      }
    });
  } else {
    googleFallbackPopup();
  }
}

function googleFallbackPopup() {
  // Simulate Google sign-in with a styled dialog (no real backend needed)
  const name = prompt('Google Sign-In\n\nEnter your Google display name:');
  if (!name) return;
  const email = prompt('Enter your Google email address (e.g. you@gmail.com):');
  if (!email || !isValidEmail(email)) { showToast('Invalid email', 'error'); return; }

  const users = JSON.parse(localStorage.getItem('minimind_users') || '{}');
  if (!users[email]) {
    users[email] = { name, password: null, avatar: null, provider: 'google', createdAt: Date.now() };
    localStorage.setItem('minimind_users', JSON.stringify(users));
  }

  currentUser = {
    uid: email, name: users[email].name || name, email,
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=7c3aed&color=fff&rounded=true`
  };
  localStorage.setItem('minimind_user', JSON.stringify(currentUser));
  enterApp();
  showToast(`🎉 Signed in with Google! Welcome, ${name}!`, 'success');
}

// Called by Google Identity Services SDK (set data-callback on button)
function handleGoogleCredential(response) {
  try {
    const payload = JSON.parse(atob(response.credential.split('.')[1]));
    currentUser = {
      uid: payload.sub, name: payload.name, email: payload.email,
      avatar: payload.picture
    };
    const users = JSON.parse(localStorage.getItem('minimind_users') || '{}');
    if (!users[payload.email]) {
      users[payload.email] = { name: payload.name, provider: 'google', avatar: payload.picture, createdAt: Date.now() };
      localStorage.setItem('minimind_users', JSON.stringify(users));
    }
    localStorage.setItem('minimind_user', JSON.stringify(currentUser));
    enterApp();
    showToast(`🎉 Welcome, ${payload.name}!`, 'success');
  } catch(e) {
    showToast('Google sign-in failed. Try email instead.', 'error');
  }
}

function signOut() {
  currentUser = null;
  chatHistory = [];
  currentSessionId = null;
  currentCategory = null;
  localStorage.removeItem('minimind_user');
  closeSettings();
  document.getElementById('app').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  showLogin();
  showToast('Signed out successfully', 'info');
}

function enterApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');

  // API key check
  if (!API_KEY && !demoMode) {
    document.getElementById('api-modal').classList.remove('hidden');
  }

  updateUserUI();
  renderHistoryList();

  // Handle sidebar on mobile
  if (window.innerWidth <= 768) {
    sidebarOpen = false;
    document.getElementById('sidebar').classList.remove('mobile-open');
  }
}

function updateUserUI() {
  if (!currentUser) return;
  const name = currentUser.name || 'User';
  const email = currentUser.email || '';
  const initial = name.charAt(0).toUpperCase();

  // Sidebar avatar
  const sba = document.getElementById('sidebar-avatar');
  if (currentUser.avatar) {
    sba.innerHTML = `<img src="${currentUser.avatar}" alt="${name}" onerror="this.parentElement.textContent='${initial}'">`;
  } else {
    sba.textContent = initial;
  }
  document.getElementById('sidebar-name').textContent = name;
  document.getElementById('sidebar-email').textContent = email;

  // Header chip
  const ha = document.getElementById('header-avatar');
  if (currentUser.avatar) {
    ha.innerHTML = `<img src="${currentUser.avatar}" alt="${name}" onerror="this.parentElement.textContent='${initial}'">`;
  } else {
    ha.textContent = initial;
  }
  document.getElementById('header-username').textContent = name.split(' ')[0];

  // Settings user info
  document.getElementById('settings-user-info').innerHTML = `
    <div class="user-avatar" style="width:36px;height:36px;font-size:15px;">${currentUser.avatar ? `<img src="${currentUser.avatar}" alt="${name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : initial}</div>
    <div><div style="font-weight:600;font-size:0.88rem;">${escapeHtml(name)}</div><div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(email)}</div></div>
  `;
}

// ============ SIDEBAR ============
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('main-content');

  if (window.innerWidth <= 768) {
    // Mobile: overlay mode
    sidebar.classList.toggle('mobile-open');
    getOrCreateSidebarOverlay().classList.toggle('visible');
  } else {
    // Desktop: push mode
    sidebarOpen = !sidebarOpen;
    if (sidebarOpen) {
      sidebar.classList.remove('collapsed');
      mainContent.classList.remove('sidebar-collapsed');
    } else {
      sidebar.classList.add('collapsed');
      mainContent.classList.add('sidebar-collapsed');
    }
  }
}
function closeSidebarMobile() {
  document.getElementById('sidebar').classList.remove('mobile-open');
  getOrCreateSidebarOverlay().classList.remove('visible');
}
function getOrCreateSidebarOverlay() {
  let overlay = document.getElementById('sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'sidebar-overlay';
    overlay.className = 'sidebar-overlay';
    overlay.onclick = closeSidebarMobile;
    document.body.appendChild(overlay);
  }
  return overlay;
}

// ============ API KEY ============
function saveApiKey() {
  const input = document.getElementById('api-key-input');
  const key = input.value.trim();
  if (!key || !key.startsWith('AIza')) { shakeElement(input); showToast('Please enter a valid Gemini API key', 'error'); return; }
  API_KEY = key; demoMode = false;
  localStorage.setItem('nexus_api_key', key);
  document.getElementById('api-modal').classList.add('hidden');
  showToast('🎉 API Key activated! MiniMind is ready.', 'success');
}
function skipApiKey() {
  demoMode = true;
  document.getElementById('api-modal').classList.add('hidden');
  showToast('⚡ Demo mode active.', 'info');
}
function updateApiKey() {
  const input = document.getElementById('settings-api-input');
  const key = input.value.trim();
  if (!key || !key.startsWith('AIza')) { shakeElement(input); showToast('Invalid API key format', 'error'); return; }
  API_KEY = key; demoMode = false;
  localStorage.setItem('nexus_api_key', key);
  closeSettings(); showToast('✅ API key updated!', 'success');
}
function toggleSettingsEye() {
  const input = document.getElementById('settings-api-input');
  input.type = input.type === 'password' ? 'text' : 'password';
}
document.getElementById('eye-btn').onclick = () => {
  const input = document.getElementById('api-key-input');
  input.type = input.type === 'password' ? 'text' : 'password';
};

function togglePw(inputId, btn) {
  const input = document.getElementById(inputId);
  input.type = input.type === 'password' ? 'text' : 'password';
}

// ============ CATEGORIES ============
function renderCategories() {
  const grid = document.getElementById('categories-grid');
  if (!grid) return;
  grid.innerHTML = CATEGORIES.map(cat => `
    <div class="category-card" id="cat-${cat.id}" onclick="selectCategory('${cat.id}')"
         role="button" tabindex="0" onkeydown="if(event.key==='Enter') selectCategory('${cat.id}')">
      <span class="card-emoji">${cat.emoji}</span>
      <div class="card-title">${cat.title}</div>
      <div class="card-desc">${cat.desc}</div>
      <span class="card-count">${cat.count}</span>
    </div>
  `).join('');
}

function selectCategory(id) {
  currentCategory = CATEGORIES.find(c => c.id === id);
  chatHistory = [];
  currentSessionId = 'sess_' + Date.now();
  openChat();
}

// ============ CHAT ============
function openChat() {
  document.getElementById('home-screen').classList.add('hidden');
  document.getElementById('chat-screen').classList.remove('hidden');
  updateCategoryBadge();

  const area = document.getElementById('messages-area');
  area.innerHTML = `
    <div class="welcome-msg">
      <span class="welcome-emoji">${currentCategory.emoji}</span>
      <h2>Ask me about ${currentCategory.title}</h2>
      <p>${currentCategory.desc}. I'll give you clear, detailed guidance to help you navigate this effectively.</p>
    </div>
  `;
  renderSuggestions(currentCategory.suggestions);
  setTimeout(() => document.getElementById('chat-input').focus(), 200);
  if (window.innerWidth <= 768) closeSidebarMobile();
}

function goHome() {
  document.getElementById('home-screen').classList.remove('hidden');
  document.getElementById('chat-screen').classList.add('hidden');
  document.getElementById('category-badge').classList.add('hidden');
  currentCategory = null; chatHistory = []; currentSessionId = null;
  renderHistoryList();
}

function newChat() {
  currentCategory = null; chatHistory = []; currentSessionId = null;
  document.getElementById('home-screen').classList.remove('hidden');
  document.getElementById('chat-screen').classList.add('hidden');
  document.getElementById('category-badge').classList.add('hidden');
  renderHistoryList();
  if (window.innerWidth <= 768) closeSidebarMobile();
}

function updateCategoryBadge() {
  const badge = document.getElementById('category-badge');
  badge.textContent = `${currentCategory.emoji} ${currentCategory.title}`;
  badge.classList.remove('hidden');
}

function renderSuggestions(suggestions) {
  document.getElementById('suggestions-row').innerHTML = suggestions.map(s => `
    <button class="suggestion-chip" onclick="useSuggestion('${s.replace(/'/g, "\\'")}')">${s}</button>
  `).join('');
}

function useSuggestion(text) {
  document.getElementById('chat-input').value = text;
  document.getElementById('suggestions-row').innerHTML = '';
  sendMessage();
}

function handleChatKey(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }
function handleQuickAsk(e) { if (e.key === 'Enter') submitQuickAsk(); }
function submitQuickAsk() {
  const input = document.getElementById('quick-ask-input');
  const text = input.value.trim();
  if (!text) return;
  currentCategory = CATEGORIES[CATEGORIES.length - 1];
  chatHistory = []; currentSessionId = 'sess_' + Date.now();
  openChat();
  setTimeout(() => { document.getElementById('chat-input').value = text; sendMessage(); }, 300);
  input.value = '';
}
function autoResize(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 160) + 'px'; }

async function sendMessage() {
  if (isLoading) return;
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = ''; input.style.height = 'auto';
  document.getElementById('suggestions-row').innerHTML = '';

  addMessageToDOM('user', text);
  chatHistory.push({ role: 'user', parts: [{ text }] });

  const typingId = showTyping();
  isLoading = true;
  document.getElementById('send-btn').disabled = true;

  try {
    let response;
    if (demoMode || !API_KEY) {
      await sleep(1500);
      response = `**Demo Mode Active** ⚡\n\nI understand you're asking about: *"${text}"*\n\nIn full mode (with a Gemini API key), I would give you detailed, expert-level guidance on this topic across my **${currentCategory.title}** domain.\n\n**To unlock full AI responses:**\n1. Get a free API key at [Google AI Studio](https://aistudio.google.com/app/apikey)\n2. Click ⚙️ Settings and enter your key\n3. Ask any question — get real AI answers!\n\n*Your chats are saved in history on the left sidebar.*`;
    } else {
      response = await callGeminiAPI(text);
    }
    removeTyping(typingId);
    const time = addMessageToDOM('ai', response);
    chatHistory.push({ role: 'model', parts: [{ text: response }] });

    // Save to history
    const title = text.length > 50 ? text.substring(0, 50) + '…' : text;
    const msgs = chatHistory.map((m, i) => ({
      role: m.role === 'model' ? 'ai' : 'user',
      text: m.parts[0].text,
      time: new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })
    }));
    saveCurrentSession(title, msgs);
  } catch (err) {
    removeTyping(typingId);
    addMessageToDOM('ai', handleApiError(err));
  } finally {
    isLoading = false;
    document.getElementById('send-btn').disabled = false;
    input.focus();
  }
}

// ============ GEMINI API ============
async function callGeminiAPI(userText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`;
  const body = {
    system_instruction: { parts: [{ text: currentCategory.systemPrompt }] },
    contents: chatHistory,
    generationConfig: { temperature: 0.7, maxOutputTokens: 1800, topK: 40, topP: 0.95 }
  };
  const res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw { status: res.status, message: err.error?.message || 'Unknown error' }; }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw { status: 0, message: 'Empty response' };
  return text;
}
function handleApiError(err) {
  if (err.status === 401 || err.status === 403) return `🔑 **API Key Error.** Update your key in ⚙️ Settings.\n\nGet a free key at [Google AI Studio](https://aistudio.google.com/app/apikey)`;
  if (err.status === 429) return `⏳ **Rate limit reached.** Please wait and try again.`;
  if (err.status >= 500) return `🔧 **Server error.** Please try again in a moment.`;
  return `⚠️ **Something went wrong.** ${err.message || 'Check your internet connection.'}`;
}

// ============ MESSAGE RENDERING ============
function addMessageToDOM(role, text, timeStr) {
  const area = document.getElementById('messages-area');
  const id = 'msg-' + Date.now() + Math.random().toString(36).substr(2,5);
  const time = timeStr || new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
  const isAI = role === 'ai';
  const userInitial = currentUser?.name?.charAt(0)?.toUpperCase() || '👤';
  const userAvatarHTML = currentUser?.avatar
    ? `<img src="${currentUser.avatar}" alt="user" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" onerror="this.parentElement.textContent='${userInitial}'">`
    : userInitial;

  const div = document.createElement('div');
  div.className = `message ${isAI ? 'msg-ai' : 'msg-user'}`;
  div.id = id;
  div.innerHTML = `
    <div class="message-avatar">${isAI ? '⚡' : userAvatarHTML}</div>
    <div class="message-content">
      <div class="message-bubble">${isAI ? formatMarkdown(text) : escapeHtml(text)}</div>
      <div class="message-meta">
        <span class="message-time">${time}</span>
        ${isAI ? `<button class="copy-btn" onclick="copyMessage('${id}')">📋 Copy</button>` : ''}
      </div>
    </div>
  `;
  area.appendChild(div);
  area.scrollTop = area.scrollHeight;
  return time;
}

function showTyping() {
  const area = document.getElementById('messages-area');
  const id = 'typing-' + Date.now();
  const div = document.createElement('div');
  div.className = 'typing-indicator'; div.id = id;
  div.innerHTML = `<div class="message-avatar" style="background:linear-gradient(135deg,var(--accent-from),var(--accent-to));border-radius:11px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">⚡</div><div class="typing-dots"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>`;
  area.appendChild(div); area.scrollTop = area.scrollHeight;
  return id;
}
function removeTyping(id) { const el = document.getElementById(id); if (el) el.remove(); }

function copyMessage(msgId) {
  const bubble = document.querySelector(`#${msgId} .message-bubble`);
  navigator.clipboard.writeText(bubble.innerText).then(() => showToast('📋 Copied!', 'success')).catch(() => showToast('Could not copy', 'error'));
}

// ============ MARKDOWN FORMATTER ============
function formatMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/```(\w+)?\n?([\s\S]*?)```/g, (_, l, c) => `<pre><code>${c.trim()}</code></pre>`);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  html = html.replace(/^#### (.*)/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.*)/gm, '<h4>$1</h4>');
  html = html.replace(/^## (.*)/gm, '<h3>$1</h3>');
  html = html.replace(/^# (.*)/gm, '<h3>$1</h3>');
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:#a78bfa">$1</a>');
  const lines = html.split('\n');
  const result = [];
  let inList = false;
  for (const line of lines) {
    const t = line.trim();
    if (!t) { if (inList) { result.push('</ul>'); inList = false; } continue; }
    if (/^[-•] /.test(t)) { if (!inList) { result.push('<ul>'); inList = true; } result.push(`<li>${t.replace(/^[-•] /, '')}</li>`); continue; }
    if (/^\d+\. /.test(t)) { result.push(`<li>${t.replace(/^\d+\. /, '')}</li>`); continue; }
    if (inList) { result.push('</ul>'); inList = false; }
    if (t.startsWith('<h') || t.startsWith('<pre') || t.startsWith('<li') || t.startsWith('<ul')) result.push(t);
    else result.push(`<p>${t}</p>`);
  }
  if (inList) result.push('</ul>');
  return result.join('');
}
function escapeHtml(text) { const d = document.createElement('div'); d.textContent = text; return d.innerHTML; }

// ============ SETTINGS ============
function openSettings() {
  const panel = document.getElementById('settings-panel');
  const overlay = document.getElementById('panel-overlay');
  document.getElementById('settings-api-input').value = API_KEY;
  panel.classList.remove('hidden'); panel.classList.add('open');
  overlay.classList.remove('hidden');
  updateUserUI();
}
function closeSettings() {
  const panel = document.getElementById('settings-panel');
  panel.classList.remove('open');
  document.getElementById('panel-overlay').classList.add('hidden');
  setTimeout(() => panel.classList.add('hidden'), 350);
}
function setAccent(from, to) {
  document.documentElement.style.setProperty('--accent-from', from);
  document.documentElement.style.setProperty('--accent-to', to);
  document.querySelectorAll('.accent-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  localStorage.setItem('minimind_accent', JSON.stringify({ from, to }));
  showToast('🎨 Accent updated!', 'success');
}
function clearAllHistory() {
  const uid = currentUser?.uid || 'guest';
  localStorage.removeItem(`nexus_sessions_${uid}`);
  renderHistoryList();
  closeSettings();
  showToast('🗑 History cleared', 'info');
}
function loadSavedAccent() {
  const saved = localStorage.getItem('minimind_accent');
  if (saved) { try { const {from,to} = JSON.parse(saved); document.documentElement.style.setProperty('--accent-from',from); document.documentElement.style.setProperty('--accent-to',to); } catch(e){} }
}

// ============ HELPERS ============
function showToast(message, type='info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const colors = { success:'#10b981', error:'#ef4444', info:'#7c3aed' };
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.cssText = `position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:${colors[type]};color:white;padding:12px 22px;border-radius:12px;font-size:0.88rem;font-weight:500;z-index:99999;box-shadow:0 8px 32px rgba(0,0,0,0.4);animation:slideUp 0.3s cubic-bezier(0.22,1,0.36,1);white-space:nowrap;font-family:var(--font);`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; toast.style.transition='all 0.3s'; setTimeout(()=>toast.remove(),300); }, 3000);
}
function shakeElement(el) { el.style.animation='shake 0.4s ease'; el.style.borderColor='#ef4444'; setTimeout(()=>{el.style.borderColor='';el.style.animation='';},1000); }
function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function sleep(ms) { return new Promise(r => setTimeout(r,ms)); }
function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff/60000) + ' min ago';
  if (diff < 86400000) return Math.floor(diff/3600000) + ' hr ago';
  return Math.floor(diff/86400000) + ' days ago';
}

// Inject shake animation
const styleEl = document.createElement('style');
styleEl.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}.side-panel.hidden{display:flex!important;}`;
document.head.appendChild(styleEl);

// Update page tab title
document.title = 'MiniMind – Real World Problem Solver';

// ============ START ============
init();
