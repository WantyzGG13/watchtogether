// ==========================================
// WatchParty Application v2.0
// Полный функционал: аккаунты, комнаты, друзья
// ==========================================

// Global error handler
window.onerror = function(msg, url, line, col, error) {
    console.error('[GLOBAL ERROR]', msg, 'at line', line, 'col', col);
    return false;
};

class WatchParty {
    constructor() {
        // User state
        this.user = null; // Current user object
        this.isGuest = false;
        this.roomId = '';
        this.currentRoom = null;
        this.isRoomAdmin = false;
        
        // Socket.IO connection
        this.socket = null;
        this.isConnected = false;
        
        // WebRTC state
        this.localStream = null;
        this.peers = new Map();
        this.remoteStreams = new Map();
        this.isVoiceConnected = false;
        this.isMuted = false;
        
        // Video state
        this.videoPlayer = null;
        this.isPlaying = false;
        this.currentTime = 0;
        this.videoDuration = 0;
        
        // UI state
        this.currentTab = 'text';
        this.showingGuestPrompt = false;
        this.avatarFrames = [];
        this.backgrounds = [];
        this.categories = [];
        this.friends = [];
        this.publicRooms = [];
        
        // DOM elements cache
        this.elements = {};
        
        // Initialize
        this.init();
    }
    
    init() {
        this.cacheElements();
        console.log('[WatchParty] Elements cached:', Object.keys(this.elements));
        this.bindEvents();
        console.log('[WatchParty] Events bound');
        this.loadFromStorage();
        this.initSocketConnection();
        this.checkUrlParams();
        console.log('[WatchParty] Initialized');
    }
    
    generateId() {
        return Math.random().toString(36).substring(2, 15);
    }
    
    cacheElements() {
        // Auth screen
        this.elements.authScreen = document.getElementById('auth-screen');
        this.elements.authTabs = document.querySelectorAll('.auth-tab');
        this.elements.loginForm = document.getElementById('login-form');
        this.elements.registerForm = document.getElementById('register-form');
        this.elements.guestBtn = document.getElementById('guest-btn');
        this.elements.loginUsername = document.getElementById('login-username');
        this.elements.loginPassword = document.getElementById('login-password');
        this.elements.registerUsername = document.getElementById('register-username');
        this.elements.registerPassword = document.getElementById('register-password');
        this.elements.registerNickname = document.getElementById('register-nickname');
        // Old elements removed during refactor - kept for compatibility but may be null
        this.elements.roomIdInput = document.getElementById('room-id');
        this.elements.joinRoomBtn = document.getElementById('join-room-btn');
        this.elements.publicRoomsList = document.getElementById('public-rooms-list');
        
        // Room screen
        this.elements.roomScreen = document.getElementById('room-screen');
        this.elements.currentRoomId = document.getElementById('current-room-id');
        this.elements.copyRoomId = document.getElementById('copy-room-id');
        this.elements.copyInviteLink = document.getElementById('copy-invite-link');
        this.elements.usersCount = document.getElementById('users-count');
        this.elements.usersList = document.getElementById('users-list');
        this.elements.voiceBtn = document.getElementById('voice-btn');
        this.elements.leaveBtn = document.getElementById('leave-btn');
        this.elements.profileBtn = document.getElementById('profile-btn');
        this.elements.friendsBtn = document.getElementById('friends-btn');
        
        // Admin controls
        this.elements.adminPanel = document.getElementById('admin-panel');
        this.elements.createRoomBtn = document.getElementById('create-room-btn');
        
        // Video
        this.elements.videoWrapper = document.getElementById('video-wrapper');
        this.elements.videoPlayer = document.getElementById('video-player');
        this.elements.videoPlaceholder = document.getElementById('video-placeholder');
        this.elements.videoUrl = document.getElementById('video-url');
        this.elements.loadVideoBtn = document.getElementById('load-video-btn');
        this.elements.searchVideoBtn = document.getElementById('search-video-btn');
        this.elements.syncBtn = document.getElementById('sync-btn');
        this.elements.fullscreenBtn = document.getElementById('fullscreen-btn');
        this.elements.videoOverlay = document.getElementById('video-overlay');
        
        // Chat
        this.elements.messages = document.getElementById('messages');
        this.elements.messageInput = document.getElementById('message-input');
        this.elements.sendBtn = document.getElementById('send-btn');
        this.elements.textChat = document.getElementById('text-chat');
        this.elements.voiceChat = document.getElementById('voice-chat');
        this.elements.tabBtns = document.querySelectorAll('.tab-btn');
        this.elements.emojiPicker = document.getElementById('emoji-picker');
        
        // Voice
        this.elements.voiceIndicator = document.getElementById('voice-indicator');
        this.elements.voiceStatusText = document.getElementById('voice-status-text');
        this.elements.voicePeers = document.getElementById('voice-peers');
        this.elements.muteBtn = document.getElementById('mute-btn');
        this.elements.connectVoiceBtn = document.getElementById('connect-voice-btn');
        this.elements.muteIcon = document.getElementById('mute-icon');
        
        // Modals
        this.elements.profileModal = document.getElementById('profile-modal');
        this.elements.friendsModal = document.getElementById('friends-modal');
        this.elements.createRoomModal = document.getElementById('create-room-modal');
        this.elements.userProfileModal = document.getElementById('user-profile-modal');
        this.elements.videoSearchModal = document.getElementById('video-search-modal');
        this.elements.guestPrompt = document.getElementById('guest-prompt');
        
        // Main Menu
        this.elements.mainMenuScreen = document.getElementById('main-menu-screen');
        this.elements.mainMenuUserDisplay = document.getElementById('main-menu-user-display');
        this.elements.mainMenuProfileBtn = document.getElementById('main-menu-profile-btn');
        this.elements.logoutBtn = document.getElementById('logout-btn');
        this.elements.createRoomQuickBtn = document.getElementById('create-room-quick-btn');
        this.elements.joinRoomQuickBtn = document.getElementById('join-room-quick-btn');
        this.elements.roomSearchInput = document.getElementById('room-search-input');
        this.elements.roomSearchBtn = document.getElementById('room-search-btn');
        this.elements.mainMenuRoomsList = document.getElementById('main-menu-rooms-list');
        this.elements.joinRoomModal = document.getElementById('join-room-modal');
        this.elements.joinRoomIdInput = document.getElementById('join-room-id-input');
        this.elements.joinRoomPasswordInput = document.getElementById('join-room-password-input');
        this.elements.joinRoomSubmitBtn = document.getElementById('join-room-submit-btn');
        
        // Toast container
        this.elements.toastContainer = document.getElementById('toast-container');
    }
    
    bindEvents() {
        // Auth tabs
        this.elements.authTabs.forEach(tab => {
            tab.addEventListener('click', () => this.switchAuthTab(tab.dataset.tab));
        });
        
        // Login/Register/Guest
        console.log('[bindEvents] login-submit element:', document.getElementById('login-submit'));
        document.getElementById('login-submit').addEventListener('click', () => this.login());
        document.getElementById('register-submit').addEventListener('click', () => this.register());
        this.elements.guestBtn.addEventListener('click', () => this.guestLogin());
        
        // Enter key on auth forms
        this.elements.loginPassword.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.login();
        });
        this.elements.registerNickname.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.register();
        });
        
        // Room join/create - only if elements exist (old UI compatibility)
        if (this.elements.joinRoomBtn) {
            this.elements.joinRoomBtn.addEventListener('click', () => this.joinRoom());
        }
        this.elements.createRoomBtn.addEventListener('click', () => this.showCreateRoomModal());
        if (this.elements.roomIdInput) {
            this.elements.roomIdInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.joinRoom();
            });
        }
        
        // Main Menu buttons
        this.elements.mainMenuProfileBtn.addEventListener('click', () => this.showProfileModal());
        this.elements.logoutBtn.addEventListener('click', () => this.logout());
        this.elements.createRoomQuickBtn.addEventListener('click', () => this.showCreateRoomModal());
        this.elements.joinRoomQuickBtn.addEventListener('click', () => this.showJoinRoomModal());
        this.elements.roomSearchBtn.addEventListener('click', () => this.searchRooms());
        this.elements.roomSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchRooms();
        });
        this.elements.joinRoomSubmitBtn.addEventListener('click', () => this.joinRoomFromModal());
        this.elements.joinRoomIdInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoomFromModal();
        });
        
        // Room controls
        this.elements.copyRoomId.addEventListener('click', () => this.copyRoomId());
        this.elements.copyInviteLink.addEventListener('click', () => this.copyInviteLink());
        this.elements.leaveBtn.addEventListener('click', () => this.leaveRoom());
        
        // Profile & Friends
        this.elements.profileBtn.addEventListener('click', () => this.showProfileModal());
        this.elements.friendsBtn.addEventListener('click', () => this.showFriendsModal());
        
        // Video
        this.elements.loadVideoBtn.addEventListener('click', () => this.loadVideo());
        this.elements.searchVideoBtn.addEventListener('click', () => this.showVideoSearch());
        this.elements.syncBtn.addEventListener('click', () => this.syncVideo());
        this.elements.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.elements.videoUrl.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.loadVideo();
        });
        
        // Video player events
        this.elements.videoPlayer.addEventListener('play', () => this.onVideoPlay());
        this.elements.videoPlayer.addEventListener('pause', () => this.onVideoPause());
        this.elements.videoPlayer.addEventListener('seeked', () => this.onVideoSeek());
        this.elements.videoPlayer.addEventListener('timeupdate', () => this.onTimeUpdate());
        
        // Chat
        this.elements.sendBtn.addEventListener('click', () => this.sendMessage());
        this.elements.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
        
        // Emoji picker
        if (this.elements.emojiPicker) {
            this.elements.emojiPicker.addEventListener('click', (e) => {
                if (e.target.dataset.emoji) {
                    this.sendReaction(e.target.dataset.emoji);
                }
            });
        }
        
        // Tabs
        this.elements.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
        
        // Voice
        this.elements.connectVoiceBtn.addEventListener('click', () => this.toggleVoiceConnection());
        this.elements.muteBtn.addEventListener('click', () => this.toggleMute());
        this.elements.voiceBtn.addEventListener('click', () => this.switchTab('voice'));
        
        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) modal.classList.remove('active');
            });
        });
        
        // Guest prompt
        const guestPromptClose = document.getElementById('guest-prompt-close');
        if (guestPromptClose) {
            guestPromptClose.addEventListener('click', () => this.hideGuestPrompt());
        }
        
        // ESC key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (document.fullscreenElement) {
                    document.exitFullscreen();
                } else {
                    document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
                }
            }
        });
    }
    
    loadFromStorage() {
        const savedUser = localStorage.getItem('watchparty_user');
        if (savedUser) {
            this.user = JSON.parse(savedUser);
            this.isGuest = this.user.isGuest || false;
            this.updateAuthUI();
        }
    }
    
    saveToStorage() {
        if (this.user) {
            localStorage.setItem('watchparty_user', JSON.stringify(this.user));
        }
    }
    
    clearStorage() {
        localStorage.removeItem('watchparty_user');
    }
    
    // ==========================================
    // AUTHENTICATION
    // ==========================================
    
    switchAuthTab(tab) {
        this.elements.authTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
        this.elements.loginForm.classList.toggle('active', tab === 'login');
        this.elements.registerForm.classList.toggle('active', tab === 'register');
    }
    
    login() {
        const username = this.elements.loginUsername.value.trim();
        const password = this.elements.loginPassword.value;
        
        if (!username || !password) {
            this.showToast('Введите имя пользователя и пароль', 'error');
            return;
        }
        
        if (!this.socket) {
            this.showToast('Нет подключения к серверу', 'error');
            return;
        }
        
        this.socket.emit('login', { username, password });
    }
    
    register() {
        const username = this.elements.registerUsername.value.trim();
        const password = this.elements.registerPassword.value;
        const nickname = this.elements.registerNickname.value.trim();
        
        if (!username || !password) {
            this.showToast('Введите имя пользователя и пароль', 'error');
            return;
        }
        
        if (password.length < 4) {
            this.showToast('Пароль должен быть не менее 4 символов', 'error');
            return;
        }
        
        if (!this.socket) {
            this.showToast('Нет подключения к серверу', 'error');
            return;
        }
        
        this.socket.emit('register', { username, password, nickname });
    }
    
    guestLogin() {
        if (!this.socket) {
            this.showToast('Нет подключения к серверу', 'error');
            return;
        }
        this.socket.emit('guest-login');
    }
    
    logout() {
        this.clearStorage();
        this.user = null;
        this.isGuest = false;
        location.reload();
    }
    
    handleLoginSuccess(data) {
        this.user = data.user;
        this.isGuest = data.isGuest || false;
        this.friends = data.friends || [];
        this.saveToStorage();
        this.updateAuthUI();
        this.showToast(`Добро пожаловать, ${this.user.nickname}!`, 'success');
        
        if (this.isGuest) {
            this.showGuestPrompt();
        }
        
        // Show main menu instead of auth screen
        this.showMainMenu();
        
        // Load public rooms for main menu
        this.socket.emit('get-public-rooms');
        this.socket.emit('get-categories');
        this.socket.emit('get-avatar-frames');
        this.socket.emit('get-backgrounds');
    }
    
    showMainMenu() {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        // Show main menu
        this.elements.mainMenuScreen.classList.add('active');
        // Update main menu user display
        this.updateMainMenuUI();
        // Load public rooms
        if (this.socket && this.isConnected) {
            this.socket.emit('get-public-rooms');
        }
    }
    
    updateMainMenuUI() {
        if (!this.user) return;
        
        // Update main menu user display
        if (this.elements.mainMenuUserDisplay) {
            const nickname = this.isGuest ? `${this.user.nickname} <span class="guest-badge">(Гость)</span>` : this.user.nickname;
            this.elements.mainMenuUserDisplay.innerHTML = `
                <img src="${this.user.avatar}" alt="" class="user-avatar-mini">
                <span class="user-nickname">${nickname}</span>
            `;
        }
        
        // Show logged-in state
        document.body.classList.add('logged-in');
        if (this.isGuest) {
            document.body.classList.add('is-guest');
        }
    }
    
    showJoinRoomModal() {
        this.elements.joinRoomModal.classList.add('active');
        this.elements.joinRoomIdInput.value = '';
        this.elements.joinRoomPasswordInput.value = '';
        this.elements.joinRoomIdInput.focus();
    }
    
    joinRoomFromModal() {
        const roomId = this.elements.joinRoomIdInput.value.trim().toUpperCase();
        const password = this.elements.joinRoomPasswordInput.value || null;
        
        if (!roomId) {
            this.showToast('Введите ID комнаты', 'error');
            return;
        }
        
        this.elements.joinRoomModal.classList.remove('active');
        
        this.socket.emit('join-room', {
            roomId: roomId,
            password: password,
            inviteCode: this.pendingInviteCode
        });
    }
    
    searchRooms() {
        const query = this.elements.roomSearchInput.value.trim().toLowerCase();
        if (!query) {
            // Show all rooms if search is empty
            this.socket.emit('get-public-rooms');
            return;
        }
        
        // Filter rooms by name
        const filtered = this.publicRooms.filter(room => 
            room.name.toLowerCase().includes(query) || 
            room.id.toLowerCase().includes(query)
        );
        this.updateMainMenuRoomsList(filtered);
    }
    
    updateMainMenuRoomsList(rooms) {
        this.publicRooms = rooms;
        if (!this.elements.mainMenuRoomsList) return;
        
        if (rooms.length === 0) {
            this.elements.mainMenuRoomsList.innerHTML = '<div class="empty-rooms">Нет публичных комнат</div>';
            return;
        }
        
        this.elements.mainMenuRoomsList.innerHTML = rooms.map(room => `
            <div class="room-card" data-room-id="${room.id}">
                <div class="room-header">
                    <span class="room-category">${this.getCategoryName(room.category)}</span>
                    <span class="room-users">👥 ${room.userCount}</span>
                </div>
                <h4 class="room-name">${this.escapeHtml(room.name)}</h4>
                <p class="room-video">${this.escapeHtml(room.videoTitle || 'Нет видео')}</p>
                <button class="btn-join-room">Присоединиться</button>
            </div>
        `).join('');
        
        // Add click handlers
        this.elements.mainMenuRoomsList.querySelectorAll('.room-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.classList.contains('btn-join-room')) {
                    const roomId = card.dataset.roomId;
                    const room = this.publicRooms.find(r => r.id === roomId);
                    if (room && room.hasPassword) {
                        this.elements.joinRoomIdInput.value = roomId;
                        this.elements.joinRoomPasswordInput.value = '';
                        this.elements.joinRoomModal.classList.add('active');
                    } else {
                        this.socket.emit('join-room', { roomId: roomId });
                    }
                }
            });
        });
    }
    
    updateAuthUI() {
        if (!this.user) return;
        
        // Update user display in header
        const userDisplay = document.getElementById('user-display');
        if (userDisplay) {
            const nickname = this.isGuest ? `${this.user.nickname} <span class="guest-badge">(Гость)</span>` : this.user.nickname;
            userDisplay.innerHTML = `
                <img src="${this.user.avatar}" alt="" class="user-avatar-mini">
                <span class="user-nickname">${nickname}</span>
            `;
        }
        
        // Show logged-in state
        document.body.classList.add('logged-in');
        if (this.isGuest) {
            document.body.classList.add('is-guest');
        }
    }
    
    showGuestPrompt() {
        if (this.elements.guestPrompt) {
            this.elements.guestPrompt.classList.add('active');
            this.showingGuestPrompt = true;
        }
    }
    
    hideGuestPrompt() {
        if (this.elements.guestPrompt) {
            this.elements.guestPrompt.classList.remove('active');
            this.showingGuestPrompt = false;
        }
    }
    
    checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        const roomId = params.get('room');
        const inviteCode = params.get('invite');
        
        if (roomId && this.elements.roomIdInput) {
            this.elements.roomIdInput.value = roomId;
            this.pendingInviteCode = inviteCode;
        }
    }
    
    // ==========================================
    // ROOM MANAGEMENT
    // ==========================================
    
    showCreateRoomModal() {
        if (!this.user) {
            this.showToast('Сначала войдите в аккаунт', 'error');
            this.switchAuthTab('login');
            return;
        }
        this.elements.createRoomModal.classList.add('active');
    }
    
    createRoom() {
        if (!this.user) {
            this.showToast('Сначала войдите в аккаунт', 'error');
            return;
        }
        
        const name = document.getElementById('room-name').value.trim();
        const password = document.getElementById('room-password').value;
        const isPublic = document.getElementById('room-public').checked;
        const category = document.getElementById('room-category').value;
        
        this.socket.emit('create-room', { name, password, isPublic, category });
    }
    
    joinRoom() {
        if (!this.user) {
            this.showToast('Сначала войдите в аккаунт', 'error');
            this.switchAuthTab('login');
            return;
        }
        
        const roomId = this.elements.roomIdInput.value.trim().toUpperCase();
        
        if (!roomId) {
            this.showToast('Введите ID комнаты', 'error');
            return;
        }
        
        this.roomId = roomId;
        
        // Check if room needs password
        const room = this.publicRooms.find(r => r.id === roomId);
        let password = null;
        
        if (room && room.hasPassword) {
            password = prompt('Введите пароль комнаты:');
            if (!password) return;
        }
        
        this.socket.emit('join-room', {
            roomId: roomId,
            password: password,
            inviteCode: this.pendingInviteCode
        });
    }
    
    handleRoomCreated(data) {
        this.roomId = data.roomId;
        this.inviteCode = data.inviteCode;
        this.inviteLink = data.inviteLink;
        
        // Auto-join the created room
        this.socket.emit('join-room', { roomId: data.roomId });
    }
    
    handleJoinedRoom(data) {
        this.roomId = data.roomId;
        this.currentRoom = data.room;
        this.isRoomAdmin = data.isAdmin;
        
        // Update UI
        this.elements.currentRoomId.textContent = this.roomId;
        // Hide all screens
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        // Show room screen
        this.elements.roomScreen.classList.add('active');
        
        // Show admin panel if admin
        if (this.elements.adminPanel) {
            this.elements.adminPanel.classList.toggle('active', this.isRoomAdmin);
        }
        
        // Update users list
        this.updateUsersList(data.room.users);
        this.updateUsersCount(data.room.users.length);
        
        // Load video state
        if (data.videoState && data.videoState.url) {
            this.elements.videoPlayer.src = data.videoState.url;
            this.elements.videoPlayer.classList.add('active');
            this.elements.videoPlaceholder.classList.add('hidden');
        }
        
        // Hide guest prompt if showing
        if (this.showingGuestPrompt) {
            this.hideGuestPrompt();
        }
        
        this.showToast(`Вы присоединились к комнате ${this.roomId}`, 'success');
    }
    
    updateUsersList(users) {
        if (!this.elements.usersList) return;
        
        this.elements.usersList.innerHTML = users.map(user => `
            <div class="user-item ${user.isAdmin ? 'admin' : ''} ${user.isGuest ? 'guest' : ''}" data-user-id="${user.id}">
                <div class="user-avatar-wrapper">
                    <img src="${user.avatar}" alt="" class="user-avatar">
                    ${user.frameId ? `<div class="avatar-frame ${user.frameId}"></div>` : ''}
                </div>
                <div class="user-info">
                    <span class="user-name">${user.nickname}</span>
                    ${user.isAdmin ? '<span class="admin-badge">Админ</span>' : ''}
                    ${user.isMuted ? '<span class="muted-badge">🔇</span>' : ''}
                </div>
                ${this.isRoomAdmin && !user.isAdmin ? `
                    <div class="user-actions">
                        <button class="btn-icon" onclick="app.muteUser('${user.id}', ${!user.isMuted})" title="${user.isMuted ? 'Размутить' : 'Замутить'}">
                            ${user.isMuted ? '🔊' : '🔇'}
                        </button>
                        <button class="btn-icon" onclick="app.kickUser('${user.id}')" title="Кикнуть">🦶</button>
                        <button class="btn-icon" onclick="app.banUser('${user.id}')" title="Забанить">🚫</button>
                        <button class="btn-icon" onclick="app.transferAdmin('${user.id}')" title="Передать админа">👑</button>
                    </div>
                ` : ''}
            </div>
        `).join('');
        
        // Add click handlers for viewing profiles
        this.elements.usersList.querySelectorAll('.user-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.user-actions')) {
                    const userId = item.dataset.userId;
                    this.showUserProfile(userId);
                }
            });
        });
    }
    
    muteUser(userId, mute) {
        this.socket.emit('mute-user', { userId, mute });
    }
    
    kickUser(userId) {
        const reason = prompt('Причина кика:');
        this.socket.emit('kick-user', { userId, reason });
    }
    
    banUser(userId) {
        const reason = prompt('Причина бана:');
        this.socket.emit('ban-user', { userId, reason });
    }
    
    transferAdmin(userId) {
        if (confirm('Передать права администратора этому пользователю?')) {
            this.socket.emit('transfer-admin', { newAdminId: userId });
        }
    }
    
    leaveRoom() {
        if (this.socket) {
            this.socket.emit('leave-room', { roomId: this.roomId });
        }
        
        this.disconnectVoice();
        
        // Reset state
        this.roomId = '';
        this.currentRoom = null;
        this.isRoomAdmin = false;
        
        // Clear UI
        this.elements.messages.innerHTML = '';
        this.elements.roomScreen.classList.remove('active');
        // Return to main menu instead of auth screen
        this.showMainMenu();
        
        if (this.elements.adminPanel) {
            this.elements.adminPanel.classList.remove('active');
        }
        
        // Reset video
        this.elements.videoPlayer.pause();
        this.elements.videoPlayer.src = '';
        this.elements.videoPlayer.classList.remove('active');
        this.elements.videoPlaceholder.classList.remove('hidden');
        
        this.showToast('Вы покинули комнату', 'warning');
        
        // Reload public rooms
        this.socket.emit('get-public-rooms');
        // Return to main menu
        this.showMainMenu();
    }
    
    leaveRoomToMainMenu() {
        if (this.socket) {
            this.socket.emit('leave-room', { roomId: this.roomId });
        }
        
        this.disconnectVoice();
        
        // Reset state
        this.roomId = '';
        this.currentRoom = null;
        this.isRoomAdmin = false;
        
        // Clear UI
        this.elements.messages.innerHTML = '';
        
        // Reset video
        this.elements.videoPlayer.pause();
        this.elements.videoPlayer.src = '';
        this.elements.videoPlayer.classList.remove('active');
        this.elements.videoPlaceholder.classList.remove('hidden');
        
        // Return to main menu
        this.showMainMenu();
        
        this.showToast('Вы покинули комнату', 'warning');
    }
    
    copyRoomId() {
        navigator.clipboard.writeText(this.roomId).then(() => {
            this.showToast('ID комнаты скопирован!', 'success');
        });
    }
    
    copyInviteLink() {
        const link = this.inviteLink || `${window.location.origin}/?room=${this.roomId}&invite=${this.inviteCode}`;
        navigator.clipboard.writeText(link).then(() => {
            this.showToast('Ссылка-приглашение скопирована!', 'success');
        });
    }
    
    updatePublicRoomsList(rooms) {
        this.publicRooms = rooms;
        // Update main menu rooms list
        this.updateMainMenuRoomsList(rooms);
        // Also update auth screen rooms list if it exists
        if (this.elements.publicRoomsList) {
            if (rooms.length === 0) {
                this.elements.publicRoomsList.innerHTML = '<div class="empty-rooms">Нет публичных комнат</div>';
                return;
            }
            
            this.elements.publicRoomsList.innerHTML = rooms.map(room => `
                <div class="room-card" data-room-id="${room.id}">
                    <div class="room-header">
                        <span class="room-category">${this.getCategoryName(room.category)}</span>
                        <span class="room-users">👥 ${room.userCount}</span>
                    </div>
                    <h4 class="room-name">${this.escapeHtml(room.name)}</h4>
                    <p class="room-video">${this.escapeHtml(room.videoTitle || 'Нет видео')}</p>
                    <button class="btn-join-room">Присоединиться</button>
                </div>
            `).join('');
            
            // Add click handlers
            this.elements.publicRoomsList.querySelectorAll('.room-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    if (e.target.classList.contains('btn-join-room')) {
                        const roomId = card.dataset.roomId;
                        this.socket.emit('join-room', { roomId: roomId });
                    }
                });
            });
        }
    }
    
    getCategoryName(categoryId) {
        const cat = this.categories.find(c => c.id === categoryId);
        return cat ? cat.name : '📦 Прочее';
    }
    
    updateUsersCount(count) {
        this.elements.usersCount.textContent = count || 0;
    }
    
    initSocketConnection() {
        // Determine server URL automatically
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const serverUrl = `${protocol}//${window.location.host}`;
        
        console.log('[Socket] Connecting to:', serverUrl);
        
        try {
            this.socket = io(serverUrl, {
                transports: ['polling', 'websocket'],
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
                timeout: 20000
            });
            
            this.setupSocketListeners();
            
            // Log connection status
            this.socket.on('connect', () => {
                console.log('[Socket] Connected successfully');
            });
            
            this.socket.on('connect_error', (err) => {
                console.error('[Socket] Connection error:', err.message);
            });
            
        } catch (e) {
            console.error('[Socket] Failed to initialize:', e);
            this.enableMockMode();
        }
    }
    
    setupSocketListeners() {
        // Connection events
        this.socket.on('connect', () => {
            this.isConnected = true;
            this.showToast('Подключено к серверу', 'success');
            
            // Auto-login if saved user
            if (this.user) {
                if (this.user.isGuest) {
                    this.socket.emit('guest-login');
                } else {
                    // For registered users, we'd need to re-auth with token
                }
            }
        });
        
        this.socket.on('disconnect', () => {
            this.isConnected = false;
            this.showToast('Отключено от сервера', 'warning');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            this.showToast('Ошибка подключения к серверу', 'error');
        });
        
        // Auth events
        this.socket.on('login-success', (data) => this.handleLoginSuccess(data));
        this.socket.on('login-error', (msg) => this.showToast(msg, 'error'));
        this.socket.on('register-success', (data) => this.handleLoginSuccess(data));
        this.socket.on('register-error', (msg) => this.showToast(msg, 'error'));
        
        // Room events
        this.socket.on('room-created', (data) => this.handleRoomCreated(data));
        this.socket.on('joined-room', (data) => this.handleJoinedRoom(data));
        this.socket.on('join-error', (msg) => this.showToast(msg, 'error'));
        this.socket.on('public-rooms', (rooms) => this.updatePublicRoomsList(rooms));
        this.socket.on('categories', (cats) => this.categories = cats);
        this.socket.on('avatar-frames', (frames) => this.avatarFrames = frames);
        this.socket.on('backgrounds', (bgs) => this.backgrounds = bgs);
        
        // User events
        this.socket.on('user-joined', (data) => {
            this.addSystemMessage(`${data.user.nickname} присоединился к комнате`);
            this.updateUsersCount(data.userCount);
            if (this.currentRoom) {
                this.currentRoom.users.push(data.user);
                this.updateUsersList(this.currentRoom.users);
            }
        });
        
        this.socket.on('user-left', (data) => {
            this.addSystemMessage(`${data.nickname} покинул комнату`);
            this.updateUsersCount(data.userCount);
            if (this.currentRoom) {
                this.currentRoom.users = this.currentRoom.users.filter(u => u.id !== data.userId);
                this.updateUsersList(this.currentRoom.users);
            }
        });
        
        // Admin events
        this.socket.on('user-muted', (data) => {
            this.showToast(`${data.by} ${data.muted ? 'замутил' : 'размутил'} пользователя`, 'info');
            if (this.currentRoom) {
                const user = this.currentRoom.users.find(u => u.id === data.userId);
                if (user) user.isMuted = data.muted;
                this.updateUsersList(this.currentRoom.users);
            }
        });
        
        this.socket.on('you-are-muted', (data) => {
            this.showToast(data.muted ? 'Вы замучены администратором' : 'Вы размучены', data.muted ? 'warning' : 'success');
        });
        
        this.socket.on('user-kicked', (data) => {
            this.showToast(`Пользователь исключён ${data.by}`, 'warning');
        });
        
        this.socket.on('kicked', (data) => {
            this.showToast(`Вы исключены: ${data.reason}`, 'error');
            this.leaveRoom();
        });
        
        this.socket.on('user-banned', (data) => {
            this.showToast(`Пользователь забанен ${data.by}`, 'warning');
        });
        
        this.socket.on('banned', (data) => {
            this.showToast(`Вы забанены: ${data.reason}`, 'error');
            this.leaveRoom();
        });
        
        this.socket.on('admin-transferred', (data) => {
            this.showToast(`Администратор передал права ${data.by}`, 'info');
            if (this.currentRoom) {
                this.currentRoom.adminId = data.newAdminId;
                this.isRoomAdmin = this.user && this.user.id === data.newAdminId;
                this.updateUsersList(this.currentRoom.users);
            }
        });
        
        // Chat events
        this.socket.on('chat-message', (data) => {
            if (data.userId !== (this.user?.id)) {
                this.addMessage(data.username, data.message, data.timestamp, false, data);
            }
        });
        
        this.socket.on('chat-error', (msg) => this.showToast(msg, 'error'));
        
        this.socket.on('reaction', (data) => {
            this.showAnimatedEmoji(data.emoji, data.animation, data.from);
        });
        
        // Video events
        this.socket.on('video-loaded', (data) => {
            if (data.url !== this.elements.videoPlayer.src) {
                this.elements.videoPlayer.src = data.url;
                this.elements.videoPlayer.load();
                this.elements.videoPlaceholder.classList.add('hidden');
                this.elements.videoPlayer.classList.add('active');
                this.elements.videoUrl.value = data.url;
                this.showToast(`Видео загружено: ${data.by}`, 'info');
            }
        });
        
        this.socket.on('video-sync', (data) => this.handleVideoSync(data));
        this.socket.on('video-error', (msg) => this.showToast(msg, 'error'));
        
        // Voice events
        this.socket.on('voice-user-joined', (data) => {
            if (data.userId !== this.user?.id) {
                this.addVoicePeer(data.userId, data.username);
                this.showToast(`${data.username} в голосовом чате`, 'info');
            }
        });
        
        this.socket.on('voice-user-left', (data) => {
            this.removeVoicePeer(data.userId);
        });
        
        this.socket.on('voice-offer', (data) => this.handleVoiceOffer(data));
        this.socket.on('voice-answer', (data) => this.handleVoiceAnswer(data));
        this.socket.on('voice-candidate', (data) => this.handleVoiceCandidate(data));
        
        // Profile events
        this.socket.on('profile-data', (data) => this.renderProfileModal(data));
        this.socket.on('profile-updated', (data) => {
            this.user = data.user;
            this.saveToStorage();
            this.updateAuthUI();
            this.showToast('Профиль обновлён', 'success');
        });
        
        // Friends events
        this.socket.on('friends-list', (list) => {
            this.friends = list;
            this.renderFriendsList();
        });
        
        this.socket.on('search-results', (results) => this.renderSearchResults(results));
        this.socket.on('friend-request', (data) => this.showFriendRequest(data));
        this.socket.on('friend-request-sent', () => this.showToast('Запрос отправлен', 'success'));
        this.socket.on('friend-request-accepted', (data) => {
            this.showToast('Запрос принят!', 'success');
            this.socket.emit('get-friends');
        });
        
        // Video search
        this.socket.on('video-search-results', (results) => this.renderVideoSearchResults(results));
    }
    
    enableMockMode() {
        // Demo mode without server
        this.isConnected = false;
        this.mockMode = true;
        this.updateUsersCount(1);
        
        this.addSystemMessage('Демо-режим: сервер недоступен, чат работает локально');
        
        // Simulate some mock users for demo
        setTimeout(() => {
            this.addSystemMessage('Алексей присоединился к комнате');
            this.updateUsersCount(2);
        }, 2000);
    }
    
    leaveRoom() {
        if (this.socket && this.isConnected) {
            this.socket.emit('leave-room', {
                roomId: this.roomId,
                userId: this.userId
            });
            this.socket.disconnect();
        }
        
        // Stop all voice connections
        this.disconnectVoice();
        
        // Reset state
        this.roomId = '';
        this.isConnected = false;
        this.mockMode = false;
        
        // Clear messages
        this.elements.messages.innerHTML = '';
        
        // Switch screens
        this.elements.roomScreen.classList.remove('active');
        this.elements.authScreen.classList.add('active');
        
        // Reset video
        this.elements.videoPlayer.pause();
        this.elements.videoPlayer.src = '';
        this.elements.videoPlayer.classList.remove('active');
        this.elements.videoPlaceholder.classList.remove('hidden');
        this.elements.videoOverlay.classList.add('hidden');
        
        this.showToast('Вы покинули комнату', 'warning');
    }
    
    copyRoomId() {
        navigator.clipboard.writeText(this.roomId).then(() => {
            this.showToast('ID комнаты скопирован!', 'success');
        });
    }
    
    updateUsersCount(count) {
        this.elements.usersCount.textContent = count || 1;
    }
    
    // ==========================================
    // VIDEO PLAYER
    // ==========================================
    
    async loadVideo() {
        const url = this.elements.videoUrl.value.trim();
        if (!url) {
            this.showToast('Введите URL видео', 'error');
            return;
        }
        
        this.showToast('Загрузка видео...', 'warning');
        
        try {
            // Check if it's a direct video URL
            if (this.isDirectVideoUrl(url)) {
                await this.loadDirectVideo(url);
            } else {
                // Try to extract or embed
                await this.loadExternalVideo(url);
            }
            
            this.elements.videoPlaceholder.classList.add('hidden');
            this.elements.videoPlayer.classList.add('active');
            this.elements.videoOverlay.classList.remove('hidden');
            
            if (this.isConnected) {
                this.socket.emit('video-loaded', {
                    roomId: this.roomId,
                    url: url,
                    userId: this.userId
                });
            }
            
            this.showToast('Видео загружено', 'success');
        } catch (error) {
            this.showToast('Ошибка загрузки видео: ' + error.message, 'error');
        }
    }
    
    isDirectVideoUrl(url) {
        const videoExtensions = ['.mp4', '.webm', '.ogg', '.m3u8', '.mpd'];
        return videoExtensions.some(ext => url.toLowerCase().includes(ext));
    }
    
    async loadDirectVideo(url) {
        this.elements.videoPlayer.src = url;
        this.elements.videoPlayer.load();
    }
    
    async loadExternalVideo(url) {
        // For external sites, we'll use a proxy/iframe approach
        // This is a simplified version - in production you'd need a server-side solution
        
        const videoContainer = this.elements.videoWrapper;
        
        // Clear existing content except placeholder
        Array.from(videoContainer.children).forEach(child => {
            if (child.id !== 'video-placeholder') {
                child.remove();
            }
        });
        
        // Create iframe for external embed
        const iframe = document.createElement('iframe');
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.style.borderRadius = '20px';
        iframe.allowFullscreen = true;
        
        // Try to convert common video URLs to embed format
        const embedUrl = this.convertToEmbedUrl(url);
        iframe.src = embedUrl;
        
        videoContainer.insertBefore(iframe, this.elements.videoPlaceholder);
        
        // Hide video player since we're using iframe
        this.elements.videoPlayer.classList.remove('active');
        this.elements.videoPlaceholder.classList.add('hidden');
        
        // Note: For series sites, you'd need server-side extraction
        this.showToast('Внешнее видео загружено (синхронизация ограничена)', 'warning');
    }
    
    convertToEmbedUrl(url) {
        // YouTube
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
            const videoId = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1];
            if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=0`;
        }
        
        // Vimeo
        if (url.includes('vimeo.com')) {
            const videoId = url.match(/vimeo\.com\/(\d+)/)?.[1];
            if (videoId) return `https://player.vimeo.com/video/${videoId}`;
        }
        
        // Rutube
        if (url.includes('rutube.ru')) {
            const videoId = url.match(/rutube\.ru\/video\/([a-zA-Z0-9]+)/)?.[1];
            if (videoId) return `https://rutube.ru/play/embed/${videoId}`;
        }
        
        // VK Video
        if (url.includes('vk.com') || url.includes('vkvideo.ru')) {
            // VK requires special handling, usually needs API
            return url;
        }
        
        // For other sites, return original URL
        return url;
    }
    
    onVideoPlay() {
        this.isPlaying = true;
        if (this.isConnected && !this.syncInProgress) {
            this.socket.emit('video-action', {
                roomId: this.roomId,
                action: 'play',
                time: this.elements.videoPlayer.currentTime
            });
        }
    }
    
    onVideoPause() {
        this.isPlaying = false;
        if (this.isConnected && !this.syncInProgress) {
            this.socket.emit('video-action', {
                roomId: this.roomId,
                action: 'pause',
                time: this.elements.videoPlayer.currentTime
            });
        }
    }
    
    onVideoSeek() {
        if (this.isConnected && !this.syncInProgress) {
            this.socket.emit('video-action', {
                roomId: this.roomId,
                action: 'seek',
                time: this.elements.videoPlayer.currentTime
            });
        }
    }
    
    onTimeUpdate() {
        this.currentTime = this.elements.videoPlayer.currentTime;
    }
    
    handleVideoSync(data) {
        if (data.userId === this.userId) return;
        
        this.syncInProgress = true;
        const video = this.elements.videoPlayer;
        
        switch (data.action) {
            case 'play':
                video.currentTime = data.time;
                video.play();
                break;
            case 'pause':
                video.currentTime = data.time;
                video.pause();
                break;
            case 'seek':
                video.currentTime = data.time;
                break;
            case 'sync':
                video.currentTime = data.time;
                if (data.isPlaying) {
                    video.play();
                } else {
                    video.pause();
                }
                break;
        }
        
        setTimeout(() => {
            this.syncInProgress = false;
        }, 100);
    }
    
    syncVideo() {
        if (this.isConnected) {
            this.socket.emit('video-action', {
                roomId: this.roomId,
                action: 'sync',
                time: this.elements.videoPlayer.currentTime,
                isPlaying: !this.elements.videoPlayer.paused
            });
            this.showToast('Синхронизация отправлена', 'success');
        } else {
            this.showToast('Сервер не подключен', 'error');
        }
    }
    
    toggleFullscreen() {
        const videoContainer = this.elements.videoWrapper;
        
        if (!document.fullscreenElement) {
            videoContainer.requestFullscreen().catch(err => {
                this.showToast('Полноэкранный режим не поддерживается', 'error');
            });
        } else {
            document.exitFullscreen();
        }
    }
    
    // ==========================================
    // TEXT CHAT
    // ==========================================
    
    sendMessage() {
        const message = this.elements.messageInput.value.trim();
        if (!message) return;
        
        if (this.isConnected && this.user) {
            this.socket.emit('chat-message', {
                roomId: this.roomId,
                message: message,
                type: 'text'
            });
        }
        
        // Add own message immediately
        this.addMessage(this.user?.nickname || 'Вы', message, Date.now(), true, {
            avatar: this.user?.avatar,
            frameId: this.user?.frameId,
            isGuest: this.isGuest,
            isAdmin: this.isRoomAdmin
        });
        
        this.elements.messageInput.value = '';
    }
    
    addMessage(username, message, timestamp, isOwn = false, data = {}) {
        const messageEl = document.createElement('div');
        messageEl.className = `message ${isOwn ? 'own' : ''} ${data.isGuest ? 'guest-message' : ''}`;
        
        const time = new Date(timestamp).toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const avatar = data.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;
        const frameClass = data.frameId ? `avatar-frame-mini ${data.frameId}` : '';
        const adminBadge = data.isAdmin ? '<span class="admin-badge-mini">👑</span>' : '';
        const guestBadge = data.isGuest ? '<span class="guest-badge-mini">Гость</span>' : '';
        
        messageEl.innerHTML = `
            <div class="message-avatar-wrapper">
                <img src="${avatar}" alt="" class="message-avatar">
                ${frameClass ? `<div class="${frameClass}"></div>` : ''}
            </div>
            <div class="message-content-wrapper">
                <div class="message-header">
                    <span class="message-author" style="color: ${isOwn ? 'var(--accent-quaternary)' : 'var(--accent-primary)'};">
                        ${isOwn ? 'Вы' : this.escapeHtml(username)}
                        ${adminBadge}
                        ${guestBadge}
                    </span>
                    <span class="message-time">${time}</span>
                </div>
                <div class="message-content">${this.escapeHtml(message)}</div>
            </div>
        `;
        
        this.elements.messages.appendChild(messageEl);
        this.scrollToBottom();
    }
    
    addSystemMessage(message) {
        const messageEl = document.createElement('div');
        messageEl.className = 'message system';
        
        const time = new Date().toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        messageEl.innerHTML = `
            <div class="message-header">
                <span class="message-author system">Система</span>
                <span class="message-time">${time}</span>
            </div>
            <div class="message-content">${this.escapeHtml(message)}</div>
        `;
        
        this.elements.messages.appendChild(messageEl);
        this.scrollToBottom();
    }
    
    scrollToBottom() {
        this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // ==========================================
    // VOICE CHAT (WebRTC)
    // ==========================================
    
    async toggleVoiceConnection() {
        if (this.isVoiceConnected) {
            this.disconnectVoice();
        } else {
            await this.connectVoice();
        }
    }
    
    async connectVoice() {
        try {
            this.elements.voiceStatusText.textContent = 'Подключение...';
            
            // Get user media
            this.localStream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 48000
                },
                video: false
            });
            
            this.isVoiceConnected = true;
            this.elements.voiceIndicator.classList.add('active');
            this.elements.voiceStatusText.textContent = 'Подключено';
            this.elements.connectVoiceBtn.textContent = 'Отключиться';
            this.elements.connectVoiceBtn.classList.add('connected');
            this.elements.muteBtn.disabled = false;
            this.elements.voiceBtn.classList.add('active');
            
            this.showToast('Голосовой чат подключен', 'success');
            
            // Setup audio visualization
            this.setupAudioVisualization();
            
            // In real implementation, start WebRTC signaling here
            if (this.isConnected) {
                this.socket.emit('voice-join', {
                    roomId: this.roomId,
                    userId: this.userId
                });
            }
            
            // Add self to voice peers list
            this.addVoicePeer(this.userId, this.username, true);
            
        } catch (error) {
            this.showToast('Ошибка доступа к микрофону: ' + error.message, 'error');
            this.elements.voiceStatusText.textContent = 'Ошибка подключения';
        }
    }
    
    disconnectVoice() {
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }
        
        // Close all peer connections
        this.peers.forEach(peer => peer.close());
        this.peers.clear();
        this.remoteStreams.clear();
        
        this.isVoiceConnected = false;
        this.isMuted = false;
        
        this.elements.voiceIndicator.classList.remove('active', 'speaking');
        this.elements.voiceStatusText.textContent = 'Отключено';
        this.elements.connectVoiceBtn.textContent = 'Подключиться';
        this.elements.connectVoiceBtn.classList.remove('connected');
        this.elements.muteBtn.disabled = true;
        this.elements.muteBtn.classList.remove('muted');
        this.elements.muteIcon.textContent = '🎤';
        this.elements.voiceBtn.classList.remove('active');
        
        // Clear peers list
        this.elements.voicePeers.innerHTML = '';
        
        if (this.isConnected) {
            this.socket.emit('voice-leave', {
                roomId: this.roomId,
                userId: this.userId
            });
        }
        
        this.showToast('Голосовой чат отключен', 'warning');
    }
    
    toggleMute() {
        if (!this.localStream) return;
        
        this.isMuted = !this.isMuted;
        this.localStream.getAudioTracks().forEach(track => {
            track.enabled = !this.isMuted;
        });
        
        if (this.isMuted) {
            this.elements.muteBtn.classList.add('muted');
            this.elements.muteIcon.textContent = '🔇';
            this.showToast('Микрофон выключен', 'warning');
        } else {
            this.elements.muteBtn.classList.remove('muted');
            this.elements.muteIcon.textContent = '🎤';
            this.showToast('Микрофон включен', 'success');
        }
    }
    
    setupAudioVisualization() {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        const microphone = audioContext.createMediaStreamSource(this.localStream);
        microphone.connect(analyser);
        
        analyser.fftSize = 256;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        
        const checkAudio = () => {
            if (!this.isVoiceConnected) return;
            
            analyser.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            
            // Show speaking indicator when audio level is above threshold
            if (average > 20) {
                this.elements.voiceIndicator.classList.add('speaking');
            } else {
                this.elements.voiceIndicator.classList.remove('speaking');
            }
            
            requestAnimationFrame(checkAudio);
        };
        
        checkAudio();
    }
    
    addVoicePeer(userId, username, isSelf = false) {
        const peerEl = document.createElement('div');
        peerEl.className = 'voice-peer';
        peerEl.dataset.userId = userId;
        
        const initials = username.substring(0, 2).toUpperCase();
        
        peerEl.innerHTML = `
            <div class="peer-avatar" style="background: ${isSelf ? 'var(--gradient-primary)' : 'var(--accent-tertiary)'};">
                ${initials}
            </div>
            <span class="peer-name">${isSelf ? 'Вы (' + username + ')' : username}</span>
            <div class="peer-status ${isSelf ? 'connected' : ''}"></div>
        `;
        
        this.elements.voicePeers.appendChild(peerEl);
    }
    
    removeVoicePeer(userId) {
        const peerEl = this.elements.voicePeers.querySelector(`[data-user-id="${userId}"]`);
        if (peerEl) {
            peerEl.remove();
        }
    }
    
    toggleVoiceTab() {
        this.switchTab('voice');
    }
    
    // ==========================================
    // WEBRTC SIGNALING (Simplified)
    // ==========================================
    
    async createPeerConnection(peerId) {
        const pc = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        });
        
        // Add local stream
        this.localStream.getTracks().forEach(track => {
            pc.addTrack(track, this.localStream);
        });
        
        // Handle remote stream
        pc.ontrack = (event) => {
            this.remoteStreams.set(peerId, event.streams[0]);
            // In production, connect to audio element
        };
        
        // Handle ICE candidates
        pc.onicecandidate = (event) => {
            if (event.candidate && this.isConnected) {
                this.socket.emit('voice-candidate', {
                    roomId: this.roomId,
                    to: peerId,
                    candidate: event.candidate
                });
            }
        };
        
        this.peers.set(peerId, pc);
        return pc;
    }
    
    async handleVoiceOffer(data) {
        const pc = await this.createPeerConnection(data.from);
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        
        this.socket.emit('voice-answer', {
            roomId: this.roomId,
            to: data.from,
            answer: answer
        });
    }
    
    async handleVoiceAnswer(data) {
        const pc = this.peers.get(data.from);
        if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        }
    }
    
    async handleVoiceCandidate(data) {
        const pc = this.peers.get(data.from);
        if (pc) {
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
    }
    
    // ==========================================
    // PROFILES & FRIENDS
    // ==========================================
    
    showProfileModal() {
        if (!this.user) return;
        this.socket.emit('get-profile', { userId: this.user.id });
        this.elements.profileModal.classList.add('active');
    }
    
    showUserProfile(userId) {
        this.socket.emit('get-profile', { userId });
        this.elements.userProfileModal.classList.add('active');
    }
    
    renderProfileModal(profile) {
        const isOwn = profile.id === this.user?.id;
        const modal = isOwn ? this.elements.profileModal : this.elements.userProfileModal;
        
        const nickname = profile.isGuest ? `${profile.nickname} <span class="guest-badge">(Гость)</span>` : profile.nickname;
        
        modal.innerHTML = `
            <div class="modal-content">
                <button class="modal-close">&times;</button>
                <div class="profile-header" style="background: ${profile.customColor || '#00f5ff'}22;">
                    <div class="profile-avatar-wrapper">
                        <img src="${profile.avatar}" alt="" class="profile-avatar">
                        ${profile.frameId ? `<div class="avatar-frame ${profile.frameId}"></div>` : ''}
                    </div>
                    <h2>${nickname}</h2>
                    ${profile.username ? `<p class="profile-username">@${profile.username}</p>` : ''}
                </div>
                <div class="profile-stats">
                    <div class="stat">
                        <span class="stat-value">${profile.roomsVisited || 0}</span>
                        <span class="stat-label">Комнат</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value">${profile.messagesSent || 0}</span>
                        <span class="stat-label">Сообщений</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value">${profile.reputation || 100}</span>
                        <span class="stat-label">Репутация</span>
                    </div>
                    ${!profile.isGuest ? `
                        <div class="stat">
                            <span class="stat-value">${Math.floor((profile.totalWatchTime || 0) / 60)}ч</span>
                            <span class="stat-label">Просмотра</span>
                        </div>
                    ` : ''}
                </div>
                ${isOwn && !profile.isGuest ? `
                    <div class="profile-edit">
                        <h3>Настройки</h3>
                        <div class="form-group">
                            <label>Никнейм</label>
                            <input type="text" id="edit-nickname" value="${profile.nickname}" maxlength="20">
                        </div>
                        <div class="form-group">
                            <label>Цвет профиля</label>
                            <input type="color" id="edit-color" value="${profile.customColor || '#00f5ff'}">
                        </div>
                        <div class="form-group">
                            <label>Рамка аватарки</label>
                            <select id="edit-frame">
                                ${this.avatarFrames.map(f => `<option value="${f.id}" ${f.id === profile.frameId ? 'selected' : ''}>${f.name}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Фон профиля</label>
                            <select id="edit-bg">
                                ${this.backgrounds.map(b => `<option value="${b.id}" ${b.id === profile.backgroundId ? 'selected' : ''}>${b.name}</option>`).join('')}
                            </select>
                        </div>
                        <button class="btn-primary" onclick="app.saveProfile()">Сохранить</button>
                    </div>
                ` : ''}
                ${!isOwn ? `
                    <div class="profile-actions">
                        ${!profile.isGuest && !profile.isFriend ? `
                            <button class="btn-primary" onclick="app.addFriend('${profile.id}')">Добавить в друзья</button>
                        ` : ''}
                        ${profile.isFriend ? `
                            <button class="btn-secondary" onclick="app.removeFriend('${profile.id}')">Удалить из друзей</button>
                        ` : ''}
                        <button class="btn-warning" onclick="app.reportUser('${profile.id}')">Пожаловаться</button>
                    </div>
                ` : ''}
            </div>
        `;
        
        // Re-bind close button
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }
    
    saveProfile() {
        const nickname = document.getElementById('edit-nickname').value.trim();
        const customColor = document.getElementById('edit-color').value;
        const frameId = document.getElementById('edit-frame').value;
        const backgroundId = document.getElementById('edit-bg').value;
        
        this.socket.emit('update-profile', { nickname, customColor, frameId, backgroundId });
    }
    
    showFriendsModal() {
        this.socket.emit('get-friends');
        this.elements.friendsModal.classList.add('active');
    }
    
    renderFriendsList() {
        const container = document.getElementById('friends-list-container');
        if (!container) return;
        
        if (this.friends.length === 0) {
            container.innerHTML = '<div class="empty-friends">У вас пока нет друзей</div>';
        } else {
            container.innerHTML = this.friends.map(friend => `
                <div class="friend-item" data-user-id="${friend.id}">
                    <div class="friend-avatar">
                        <img src="${friend.avatar}" alt="">
                        ${friend.frameId ? `<div class="avatar-frame ${friend.frameId}"></div>` : ''}
                        <span class="online-status ${friend.isOnline ? 'online' : 'offline'}"></span>
                    </div>
                    <div class="friend-info">
                        <span class="friend-name">${friend.nickname}</span>
                        <span class="friend-status">${friend.isOnline ? 'Онлайн' : 'Офлайн'}</span>
                    </div>
                    <button class="btn-icon" onclick="app.showUserProfile('${friend.id}')">👤</button>
                    <button class="btn-icon" onclick="app.removeFriend('${friend.id}')">❌</button>
                </div>
            `).join('');
        }
    }
    
    searchUsers(query) {
        if (!query || query.length < 2) return;
        this.socket.emit('search-user', { query });
    }
    
    renderSearchResults(results) {
        const container = document.getElementById('search-results');
        if (!container) return;
        
        if (results.length === 0) {
            container.innerHTML = '<div class="no-results">Ничего не найдено</div>';
        } else {
            container.innerHTML = results.map(user => `
                <div class="search-result" data-user-id="${user.id}">
                    <img src="${user.avatar}" alt="" class="result-avatar">
                    <div class="result-info">
                        <span class="result-name">${user.nickname}</span>
                        <span class="result-username">@${user.username}</span>
                    </div>
                    <button class="btn-small" onclick="app.addFriend('${user.id}')">Добавить</button>
                </div>
            `).join('');
        }
    }
    
    addFriend(userId) {
        this.socket.emit('send-friend-request', { userId });
    }
    
    removeFriend(userId) {
        if (confirm('Удалить из друзей?')) {
            this.socket.emit('remove-friend', { userId });
        }
    }
    
    showFriendRequest(data) {
        this.showToast(`${data.from.nickname} хочет добавить вас в друзья!`, 'info');
        // Could show a modal here
    }
    
    reportUser(userId) {
        const reason = prompt('Причина жалобы:');
        if (reason) {
            this.socket.emit('report-user', { userId, reason });
            this.showToast('Жалоба отправлена', 'success');
        }
    }
    
    // ==========================================
    // VIDEO SEARCH
    // ==========================================
    
    showVideoSearch() {
        this.elements.videoSearchModal.classList.add('active');
    }
    
    searchVideo(query) {
        if (!query) return;
        this.socket.emit('search-video', { query });
    }
    
    renderVideoSearchResults(results) {
        const container = document.getElementById('video-search-results');
        if (!container) return;
        
        container.innerHTML = results.map(video => `
            <div class="video-result">
                <div class="video-info">
                    <h4>${this.escapeHtml(video.title)}</h4>
                    <span class="video-source">${video.source}</span>
                </div>
                <button class="btn-small" onclick="app.selectVideo('${video.url}')">Выбрать</button>
            </div>
        `).join('');
    }
    
    selectVideo(url) {
        this.elements.videoUrl.value = url;
        this.elements.videoSearchModal.classList.remove('active');
        this.loadVideo();
    }
    
    // ==========================================
    // ANIMATED REACTIONS
    // ==========================================
    
    sendReaction(emojiId) {
        this.socket.emit('send-reaction', { emojiId });
    }
    
    showAnimatedEmoji(emoji, animation, from) {
        const el = document.createElement('div');
        el.className = `emoji-reaction ${animation}`;
        el.textContent = emoji;
        el.style.left = Math.random() * 80 + 10 + '%';
        el.style.top = Math.random() * 60 + 20 + '%';
        
        document.body.appendChild(el);
        
        setTimeout(() => el.remove(), 2000);
    }
    
    // ==========================================
    // UI HELPERS
    // ==========================================
    
    switchTab(tabName) {
        this.elements.tabBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        
        this.elements.textChat.classList.toggle('active', tabName === 'text');
        this.elements.voiceChat.classList.toggle('active', tabName === 'voice');
    }
    
    showToast(message, type = 'info') {
        // Fallback if toast container not found
        if (!this.elements.toastContainer) {
            console.log(`[Toast ${type}]`, message);
            return;
        }
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        this.elements.toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 4000);
    }
}

// ==========================================
// INITIALIZATION
// ==========================================
// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('[APP] DOM loaded, creating WatchParty instance...');
    window.app = new WatchParty();
    console.log('[APP] window.app created:', window.app ? 'YES' : 'NO');
    console.log('[APP] window.app.login:', typeof window.app.login);
    console.log('[APP] window.app.register:', typeof window.app.register);
    console.log('[APP] window.app.guestLogin:', typeof window.app.guestLogin);
});

// Polyfill for older browsers
if (!window.RTCPeerConnection) {
    window.RTCPeerConnection = window.webkitRTCPeerConnection || window.mozRTCPeerConnection;
}
