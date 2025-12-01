// ==================== CONFIG ====================
const CONFIG = {
    API_BASE: window.location.hostname === 'localhost' ? 'http://localhost:3000/api' : '/api',
    GOOGLE_CLIENT_ID: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
    JITSI_DOMAIN: 'meet.jit.si',
    OWNER_EMAIL: 'islamettiboev@gmail.com'
};

// ==================== STATE ====================
const state = {
    user: null,
    token: null,
    currentPage: 'home',
    chatHistory: [],
    materials: [],
    currentTest: null,
    testTimer: null
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    loadUser();
    initNavigation();
    loadMaterials();
    setTimeout(() => {
        document.getElementById('loading').style.display = 'none';
    }, 500);
});

// ==================== API CALLS ====================
async function callAPI(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
    
    try {
        const options = { method, headers };
        if (body && method !== 'GET') options.body = JSON.stringify(body);
        
        const response = await fetch(`${CONFIG.API_BASE}${endpoint}`, options);
        const text = await response.text();
        
        let data;
        try {
            data = text ? JSON.parse(text) : {};
        } catch (e) {
            data = { error: 'Server javob bermadi' };
        }
        
        if (!response.ok) throw new Error(data.error || `Xatolik: ${response.status}`);
        return data;
    } catch (error) {
        console.error('API error:', error);
        throw error;
    }
}

// ==================== AUTH ====================
function loadUser() {
    const token = localStorage.getItem('ielts_token');
    const userStr = localStorage.getItem('ielts_user');
    
    if (token && userStr) {
        try {
            state.token = token;
            state.user = JSON.parse(userStr);
            updateAuthUI();
        } catch (e) {
            logout();
        }
    }
}

function saveAuth(token, user) {
    state.token = token;
    state.user = user;
    localStorage.setItem('ielts_token', token);
    localStorage.setItem('ielts_user', JSON.stringify(user));
    updateAuthUI();
}

function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('ielts_token');
    localStorage.removeItem('ielts_user');
    updateAuthUI();
    showPage('home');
    showToast('Chiqish muvaffaqiyatli!', 'success');
}

function updateAuthUI() {
    const userMenu = document.getElementById('user-menu');
    const uploadSection = document.getElementById('upload-section');
    const ownerControls = document.getElementById('owner-live-controls');
    const navLive = document.getElementById('nav-live');
    
    if (state.user) {
        const isOwner = state.user.role === 'owner' || state.user.email === CONFIG.OWNER_EMAIL;
        
        userMenu.innerHTML = `
            <span style="color: var(--text-secondary);">${state.user.name || state.user.email}</span>
            ${state.user.photoURL ? `<img src="${state.user.photoURL}" class="user-avatar" alt="Avatar">` : ''}
            ${isOwner ? `<button class="btn btn-secondary" onclick="showPage('admin')">⚙️</button>` : ''}
            <button class="btn btn-secondary" onclick="logout()">Chiqish</button>
        `;
        
        if (uploadSection) uploadSection.classList.toggle('hidden', !isOwner);
        if (ownerControls) ownerControls.classList.toggle('hidden', !isOwner);
        if (navLive) navLive.classList.remove('hidden');
    } else {
        userMenu.innerHTML = `<button class="btn btn-login" onclick="openModal('auth')">Kirish</button>`;
        if (uploadSection) uploadSection.classList.add('hidden');
        if (ownerControls) ownerControls.classList.add('hidden');
        if (navLive) navLive.classList.add('hidden');
    }
}

// ==================== GOOGLE SIGN-IN ====================
function loginWithGoogle() {
    showToast('Google OAuth sozlanmagan. Email bilan kiring.', 'info');
}

// ==================== EMAIL AUTH ====================
async function loginWithEmail(event) {
    event.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const result = await callAPI('/auth/email', 'POST', { email, password, action: 'login' });
        if (result.success) {
            saveAuth(result.token, result.user);
            closeModal('auth');
            showToast(`Xush kelibsiz! 🎉`, 'success');
        }
    } catch (error) {
        // Local fallback
        localLogin(email, password);
    }
}

async function registerWithEmail(event) {
    event.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    try {
        const result = await callAPI('/auth/email', 'POST', { name, email, password, action: 'register' });
        if (result.success) {
            saveAuth(result.token, result.user);
            closeModal('register');
            showToast(`Muvaffaqiyatli ro'yxatdan o'tdingiz! 🎉`, 'success');
        }
    } catch (error) {
        localRegister(name, email, password);
    }
}

function localLogin(email, password) {
    const users = JSON.parse(localStorage.getItem('ielts_users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        const isOwner = email === CONFIG.OWNER_EMAIL;
        const userData = { ...user, role: isOwner ? 'owner' : 'user' };
        delete userData.password;
        saveAuth('local_' + Date.now(), userData);
        closeModal('auth');
        showToast(`Xush kelibsiz! 🎉`, 'success');
    } else {
        showToast('Email yoki parol noto\'g\'ri', 'error');
    }
}

function localRegister(name, email, password) {
    const users = JSON.parse(localStorage.getItem('ielts_users') || '[]');
    
    if (users.find(u => u.email === email)) {
        showToast('Bu email allaqachon ro\'yxatdan o\'tgan', 'error');
        return;
    }
    
    const isOwner = email === CONFIG.OWNER_EMAIL;
    const newUser = {
        id: Date.now().toString(),
        name, email, password,
        role: isOwner ? 'owner' : 'user',
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    localStorage.setItem('ielts_users', JSON.stringify(users));
    
    const userData = { ...newUser };
    delete userData.password;
    saveAuth('local_' + Date.now(), userData);
    closeModal('register');
    showToast(`Muvaffaqiyatli ro'yxatdan o'tdingiz! 🎉`, 'success');
}

function showRegisterForm() { closeModal('auth'); openModal('register'); }
function showLoginForm() { closeModal('register'); openModal('auth'); }

// ==================== NAVIGATION ====================
function initNavigation() {
    document.querySelectorAll('nav a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            if (page) showPage(page);
        });
    });
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    
    const targetPage = document.getElementById(`page-${pageId}`);
    if (targetPage) {
        targetPage.classList.add('active');
        state.currentPage = pageId;
        
        document.querySelectorAll('nav a').forEach(link => {
            link.classList.toggle('active', link.dataset.page === pageId);
        });
        
        if (pageId === 'materials') loadMaterials();
        if (pageId === 'admin') loadAdminData();
    }
    window.scrollTo(0, 0);
}

// ==================== MODALS ====================
function openModal(modalId) { document.getElementById(`modal-${modalId}`).classList.add('active'); }
function closeModal(modalId) { document.getElementById(`modal-${modalId}`).classList.remove('active'); }

// ==================== TOAST ====================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span> ${message}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==================== AI CHAT ====================
async function sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;
    
    input.value = '';
    addChatMessage(message, 'user');
    const loadingId = addChatMessage('Javob yozilmoqda...', 'ai', true);
    
    try {
        const result = await callAPI('/chat', 'POST', { message, history: state.chatHistory.slice(-10) });
        document.getElementById(loadingId)?.remove();
        
        if (result.response) {
            addChatMessage(result.response, 'ai');
            state.chatHistory.push({ role: 'user', content: message }, { role: 'assistant', content: result.response });
        } else {
            throw new Error('Javob olinmadi');
        }
    } catch (error) {
        document.getElementById(loadingId)?.remove();
        addChatMessage(getFallbackResponse(message), 'ai');
    }
}

function addChatMessage(content, type, isLoading = false) {
    const container = document.getElementById('chat-messages');
    const id = 'msg_' + Date.now();
    const div = document.createElement('div');
    div.className = `chat-message ${type}`;
    div.id = id;
    div.innerHTML = isLoading ? `<span style="animation: pulse 1s infinite;">${content}</span>` : content;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
    return id;
}

function getFallbackResponse(message) {
    const lower = message.toLowerCase();
    if (lower.includes('listening')) return "Listening bo'limi uchun: 1) Har kuni 30 daqiqa audio tinglang, 2) Note-taking mashq qiling.";
    if (lower.includes('reading')) return "Reading uchun: Skimming va scanning texnikalarini o'rganing.";
    if (lower.includes('writing')) return "Writing uchun: Task 1 - 20 daqiqa, Task 2 - 40 daqiqa.";
    if (lower.includes('speaking')) return "Speaking uchun: Har kuni ingliz tilida gapiring.";
    return "Men IELTS yordamchisiman. Listening, Reading, Writing, Speaking haqida savol bering!";
}

// ==================== MATERIALS ====================
async function loadMaterials() {
    try {
        const result = await callAPI('/materials', 'GET');
        if (result.materials) {
            state.materials = result.materials;
            renderMaterials();
        }
    } catch (error) {
        state.materials = JSON.parse(localStorage.getItem('ielts_materials') || '[]');
        renderMaterials();
    }
}

function renderMaterials() {
    const grid = document.getElementById('materials-grid');
    const noMaterials = document.getElementById('no-materials');
    
    if (!state.materials.length) {
        grid.innerHTML = '';
        noMaterials.classList.remove('hidden');
        return;
    }
    
    noMaterials.classList.add('hidden');
    grid.innerHTML = state.materials.map(m => `
        <div class="material-card">
            <div class="material-icon ${m.category}">
                ${m.category === 'video' ? '🎬' : m.category === 'audio' ? '🎧' : '📄'}
            </div>
            <div class="material-title">${m.title}</div>
            <div class="material-meta">${m.category.toUpperCase()} • ${new Date(m.created_at || m.createdAt).toLocaleDateString()}</div>
            ${m.file_url ? `<a href="${m.file_url}" target="_blank" class="btn btn-secondary" style="margin-top: 12px; width: 100%;">📥 Yuklab olish</a>` : ''}
        </div>
    `).join('');
}

let selectedFile = null;

function handleFileSelect(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) { showToast('Fayl 100MB dan katta', 'error'); return; }
    selectedFile = file;
    document.getElementById('upload-filename').textContent = file.name;
    document.getElementById('upload-preview').classList.remove('hidden');
}

async function uploadMaterial() {
    if (!selectedFile) { showToast('Fayl tanlang', 'error'); return; }
    
    const title = document.getElementById('upload-title').value.trim();
    const category = document.getElementById('upload-category').value;
    if (!title) { showToast('Sarlavha kiriting', 'error'); return; }
    
    showToast('Yuklanmoqda...', 'info');
    
    const newMaterial = {
        id: Date.now().toString(),
        title, category,
        file_type: selectedFile.type,
        file_url: URL.createObjectURL(selectedFile),
        created_at: new Date().toISOString(),
        uploaded_by: state.user?.email
    };
    
    state.materials.unshift(newMaterial);
    localStorage.setItem('ielts_materials', JSON.stringify(state.materials));
    renderMaterials();
    
    selectedFile = null;
    document.getElementById('upload-title').value = '';
    document.getElementById('file-input').value = '';
    document.getElementById('upload-preview').classList.add('hidden');
    showToast('Material yuklandi! ✓', 'success');
}

// ==================== TESTS ====================
function startTest(type) {
    if (!state.user) { openModal('auth'); showToast('Avval tizimga kiring', 'info'); return; }
    
    state.currentTest = {
        type,
        questions: generateQuestions(type),
        answers: {},
        startTime: Date.now()
    };
    
    renderTest();
    showPage('test-active');
    startTimer();
}

function generateQuestions(type) {
    const questions = [];
    const count = type === 'writing' ? 2 : 10;
    
    for (let i = 0; i < count; i++) {
        if (type === 'writing') {
            questions.push({
                id: i + 1, type: 'essay',
                prompt: i === 0 ? 'Describe the chart below.' : 'To what extent do you agree or disagree?'
            });
        } else if (type === 'speaking') {
            questions.push({ id: i + 1, type: 'speaking', prompt: `Speaking question ${i + 1}` });
        } else {
            questions.push({
                id: i + 1, type: 'multiple',
                question: `Sample ${type} question ${i + 1}`,
                options: ['Option A', 'Option B', 'Option C', 'Option D']
            });
        }
    }
    return questions;
}

function renderTest() {
    const container = document.getElementById('test-questions');
    container.innerHTML = state.currentTest.questions.map(q => {
        if (q.type === 'essay') {
            return `<div class="question-card"><div class="question-number">Task ${q.id}</div><div class="question-text">${q.prompt}</div><textarea class="form-input" style="min-height: 200px;" placeholder="Write your answer here..." onchange="saveAnswer(${q.id}, this.value)"></textarea></div>`;
        } else if (q.type === 'speaking') {
            return `<div class="question-card"><div class="question-number">Part ${q.id}</div><div class="question-text">${q.prompt}</div><button class="btn btn-primary" onclick="startRecording(${q.id})">🎤 Yozishni boshlash</button></div>`;
        } else {
            return `<div class="question-card"><div class="question-number">Question ${q.id}</div><div class="question-text">${q.question}</div><div class="options">${q.options.map((opt, idx) => `<div class="option" onclick="selectOption(${q.id}, ${idx}, this)"><span class="option-letter">${String.fromCharCode(65 + idx)}</span>${opt}</div>`).join('')}</div></div>`;
        }
    }).join('');
}

function selectOption(questionId, optionIdx, element) {
    element.parentElement.querySelectorAll('.option').forEach(o => o.classList.remove('selected'));
    element.classList.add('selected');
    state.currentTest.answers[questionId] = optionIdx;
}

function saveAnswer(questionId, value) { state.currentTest.answers[questionId] = value; }

function startTimer() {
    const duration = state.currentTest.type === 'speaking' ? 15 * 60 : 60 * 60;
    let remaining = duration;
    
    state.testTimer = setInterval(() => {
        remaining--;
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        document.getElementById('test-timer').textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        if (remaining <= 0) submitTest();
    }, 1000);
}

function endTest() {
    if (state.testTimer) { clearInterval(state.testTimer); state.testTimer = null; }
    state.currentTest = null;
    showPage('tests');
}

function submitTest() {
    if (state.testTimer) { clearInterval(state.testTimer); state.testTimer = null; }
    
    const answered = Object.keys(state.currentTest.answers).length;
    const total = state.currentTest.questions.length;
    const score = ((answered / total) * 9).toFixed(1);
    
    showToast(`Test yakunlandi! Taxminiy ball: ${score}`, 'success');
    
    const results = JSON.parse(localStorage.getItem('ielts_results') || '[]');
    results.push({ type: state.currentTest.type, score, date: new Date().toISOString() });
    localStorage.setItem('ielts_results', JSON.stringify(results));
    
    state.currentTest = null;
    showPage('tests');
}

// ==================== LIVE SESSION ====================
function generateInviteCode() {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    const display = document.getElementById('generated-invite-code');
    display.textContent = code;
    display.classList.remove('hidden');
    
    const invites = JSON.parse(localStorage.getItem('ielts_invites') || '[]');
    invites.push({ code, createdBy: state.user?.email, createdAt: new Date().toISOString(), roomName: 'IELTS-Live-' + Date.now() });
    localStorage.setItem('ielts_invites', JSON.stringify(invites));
    showToast('Invite kod yaratildi! ' + code, 'success');
}

function joinWithInvite() {
    const code = document.getElementById('invite-code-input').value.trim().toUpperCase();
    if (!code) { showToast('Invite kod kiriting', 'error'); return; }
    
    const invites = JSON.parse(localStorage.getItem('ielts_invites') || '[]');
    const invite = invites.find(i => i.code === code);
    
    if (!invite) { showToast('Invite kod topilmadi', 'error'); return; }
    startJitsiCall(invite.roomName || 'IELTS-Live');
}

function startLiveSession() {
    const name = document.getElementById('session-name').value.trim() || 'IELTS Live Dars';
    const roomName = 'IELTS-' + name.replace(/\s+/g, '-') + '-' + Date.now();
    startJitsiCall(roomName);
}

function startJitsiCall(roomName) {
    const container = document.getElementById('live-video-container');
    const frame = document.getElementById('jitsi-frame');
    container.classList.remove('hidden');
    frame.src = `https://${CONFIG.JITSI_DOMAIN}/${roomName}`;
    showToast('Live session boshlandi!', 'success');
}

function endLiveSession() {
    const container = document.getElementById('live-video-container');
    const frame = document.getElementById('jitsi-frame');
    frame.src = '';
    container.classList.add('hidden');
    showToast('Live session tugatildi', 'info');
}

// ==================== ADMIN ====================
function loadAdminData() {
    const users = JSON.parse(localStorage.getItem('ielts_users') || '[]');
    const materials = JSON.parse(localStorage.getItem('ielts_materials') || '[]');
    const results = JSON.parse(localStorage.getItem('ielts_results') || '[]');
    
    document.getElementById('stat-users').textContent = users.length;
    document.getElementById('stat-materials').textContent = materials.length;
    document.getElementById('stat-tests').textContent = results.length;
    showAdminTab('users');
}

function showAdminTab(tab) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t.textContent.toLowerCase().includes(tab)));
    
    const content = document.getElementById('admin-content');
    
    if (tab === 'users') {
        const users = JSON.parse(localStorage.getItem('ielts_users') || '[]');
        content.innerHTML = `<div class="materials-grid">${users.map(u => `<div class="material-card"><div class="material-title">${u.name || u.email}</div><div class="material-meta">${u.email}</div><div class="material-meta">${u.role} • ${new Date(u.createdAt).toLocaleDateString()}</div></div>`).join('') || '<p style="color: var(--text-muted);">Foydalanuvchilar yo\'q</p>'}</div>`;
    } else if (tab === 'materials') {
        const materials = JSON.parse(localStorage.getItem('ielts_materials') || '[]');
        content.innerHTML = `<div class="materials-grid">${materials.map(m => `<div class="material-card"><div class="material-title">${m.title}</div><div class="material-meta">${m.category}</div><button class="btn btn-secondary" style="margin-top: 8px;" onclick="deleteMaterial('${m.id}')">🗑️ O'chirish</button></div>`).join('') || '<p style="color: var(--text-muted);">Materiallar yo\'q</p>'}</div>`;
    } else if (tab === 'invites') {
        const invites = JSON.parse(localStorage.getItem('ielts_invites') || '[]');
        content.innerHTML = `<button class="btn btn-primary" style="margin-bottom: 20px;" onclick="generateInviteCode()">🎟️ Yangi kod yaratish</button><div class="materials-grid">${invites.map(i => `<div class="material-card"><div class="invite-code-display" style="font-size: 1.2rem; padding: 12px;">${i.code}</div><div class="material-meta">${new Date(i.createdAt).toLocaleDateString()}</div></div>`).join('') || '<p style="color: var(--text-muted);">Invite kodlar yo\'q</p>'}</div>`;
    }
}

function deleteMaterial(id) {
    state.materials = state.materials.filter(m => m.id !== id);
    localStorage.setItem('ielts_materials', JSON.stringify(state.materials));
    showAdminTab('materials');
    showToast('Material o\'chirildi', 'success');
}

// ==================== SPEECH RECOGNITION ====================
function startRecording(questionId) {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showToast('Brauzeringiz speech recognition ni qo\'llab-quvvatlamaydi', 'error');
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.onresult = (event) => {
        const transcript = Array.from(event.results).map(r => r[0].transcript).join('');
        state.currentTest.answers[questionId] = transcript;
    };
    recognition.start();
    showToast('Gapiring...', 'info');
}

console.log('IELTS Pro 2026 loaded!');

