const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ==========================================
// DATABASE
// ==========================================
const users = new Map();
const rooms = new Map();
const friends = new Map();
const friendRequests = new Map();
const reports = new Map();

// Avatar frames - 20 unique designs
const AVATAR_FRAMES = [
    { id: 'none', name: 'Без рамки', color: 'transparent', style: 'none' },
    { id: 'neon', name: '🔥 Неоновая', color: '#00f5ff', style: 'neon-glow' },
    { id: 'fire', name: '🔥 Огненная', color: '#ff6b35', style: 'fire-glow' },
    { id: 'ice', name: '❄️ Ледяная', color: '#00d9a5', style: 'ice-glow' },
    { id: 'royal', name: '👑 Королевская', color: '#9d4edd', style: 'royal-border' },
    { id: 'gold', name: '⭐ Золотая', color: '#ffd700', style: 'gold-shine' },
    { id: 'cyber', name: '💜 Кибер', color: '#ff00ff', style: 'cyber-pulse' },
    { id: 'forest', name: '🌿 Лесная', color: '#228b22', style: 'forest-aura' },
    { id: 'cosmic', name: '🌌 Космическая', color: '#4b0082', style: 'cosmic-sparkle' },
    { id: 'rainbow', name: '🌈 Радуга', color: 'gradient', style: 'animated-rainbow' },
    { id: 'electric', name: '⚡ Электрическая', color: '#ffff00', style: 'electric-zap' },
    { id: 'shadow', name: '🌑 Теневая', color: '#4a0080', style: 'shadow-void' },
    { id: 'crystal', name: '💎 Кристальная', color: '#00ffff', style: 'crystal-shine' },
    { id: 'blood', name: '🩸 Кровавая', color: '#8b0000', style: 'blood-drip' },
    { id: 'angel', name: '👼 Ангельская', color: '#fff8dc', style: 'angel-wings' },
    { id: 'demon', name: '😈 Демоническая', color: '#dc143c', style: 'demon-horns' },
    { id: 'ninja', name: '🥷 Ниндзя', color: '#2f4f4f', style: 'ninja-smoke' },
    { id: 'galaxy', name: '🌠 Галактика', color: '#9932cc', style: 'galaxy-swirl' },
    { id: 'heart', name: '💕 Сердечки', color: '#ff69b4', style: 'floating-hearts' },
    { id: 'vip', name: '💎 VIP', color: '#00ced1', style: 'vip-diamond' },
    { id: 'developer', name: '💻 Разработчик', color: '#32cd32', style: 'code-binary' }
];

// Profile backgrounds - 20 animated styles
const PROFILE_BACKGROUNDS = [
    { id: 'none', name: 'Без фона', animation: 'none' },
    { id: 'particles', name: '✨ Частицы', animation: 'particles' },
    { id: 'waves', name: '🌊 Волны', animation: 'waves' },
    { id: 'grid', name: '📐 Сетка', animation: 'grid' },
    { id: 'stars', name: '⭐ Звёзды', animation: 'stars' },
    { id: 'neon-rain', name: '🌧️ Неоновый дождь', animation: 'neon-rain' },
    { id: 'bubbles', name: '🫧 Пузыри', animation: 'bubbles' },
    { id: 'matrix', name: '🟢 Матрица', animation: 'matrix' },
    { id: 'aurora', name: '🌌 Северное сияние', animation: 'aurora' },
    { id: 'fireflies', name: '🪲 Светлячки', animation: 'fireflies' },
    { id: 'snow', name: '❄️ Снегопад', animation: 'snow' },
    { id: 'confetti', name: '🎊 Конфетти', animation: 'confetti' },
    { id: 'hearts', name: '💗 Парящие сердца', animation: 'floating-hearts' },
    { id: 'geometric', name: '🔷 Геометрия', animation: 'geometric' },
    { id: 'gradient-flow', name: '🎨 Градиентный поток', animation: 'gradient-flow' },
    { id: 'circuit', name: '⚡ Цифровые схемы', animation: 'circuit' },
    { id: 'plasma', name: '🌈 Плазма', animation: 'plasma' },
    { id: 'sparks', name: '✨ Искры', animation: 'sparks' },
    { id: 'smoke', name: '💨 Дым', animation: 'smoke' },
    { id: 'bokeh', name: '🔮 Боке', animation: 'bokeh' },
    { id: 'clouds', name: '☁️ Облака', animation: 'clouds' }
];

// Categories
const CATEGORIES = [
    { id: 'movies', name: '🎬 Фильмы', keywords: ['фильм', 'movie', 'кино', 'film'] },
    { id: 'series', name: '📺 Сериалы', keywords: ['сериал', 'series', 'сезон', 'season'] },
    { id: 'anime', name: '🍥 Аниме', keywords: ['аниме', 'anime', 'манга'] },
    { id: 'cartoons', name: '🎨 Мультфильмы', keywords: ['мульт', 'cartoon', 'disney'] },
    { id: 'documentary', name: '📚 Документальное', keywords: ['документал'] },
    { id: 'music', name: '🎵 Музыка', keywords: ['музыка', 'music', 'клип'] },
    { id: 'other', name: '📦 Прочее', keywords: [] }
];

// Animated emojis
const ANIMATED_EMOJIS = [
    { id: 'fire', emoji: '🔥', animation: 'shake' },
    { id: 'clap', emoji: '👏', animation: 'bounce' },
    { id: 'heart', emoji: '❤️', animation: 'pulse' },
    { id: 'laugh', emoji: '😂', animation: 'shake' },
    { id: 'cool', emoji: '😎', animation: 'slide' },
    { id: 'cry', emoji: '😭', animation: 'bounce' },
    { id: 'angry', emoji: '😡', animation: 'shake' },
    { id: 'wow', emoji: '😮', animation: 'pop' },
    { id: 'party', emoji: '🎉', animation: 'spin' },
    { id: '100', emoji: '💯', animation: 'pulse' }
];

function generateId() {
    return crypto.randomBytes(16).toString('hex');
}

function generateRoomId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

function generateInviteCode() {
    return crypto.randomBytes(8).toString('base64url');
}

function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

function categorizeRoom(title = '') {
    const lowerTitle = title.toLowerCase();
    for (const cat of CATEGORIES) {
        if (cat.id === 'other') continue;
        for (const keyword of cat.keywords) {
            if (lowerTitle.includes(keyword.toLowerCase())) return cat.id;
        }
    }
    return 'other';
}

function generateNeonAvatar(seed) {
    const colors = ['#00f5ff', '#9d4edd', '#00d9a5', '#ff6b35', '#ff006e'];
    const color = colors[Math.abs(seed.split('').reduce((a,b)=>a+b.charCodeAt(0),0)) % colors.length];
    return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='45' fill='%23111827' stroke='${encodeURIComponent(color)}' stroke-width='3'/%3E%3Ccircle cx='50' cy='40' r='15' fill='${encodeURIComponent(color)}' opacity='0.8'/%3E%3Cellipse cx='50' cy='75' rx='25' ry='15' fill='${encodeURIComponent(color)}' opacity='0.6'/%3E%3C/svg%3E`;
}

// ==========================================
// SOCKET.IO HANDLERS
// ==========================================

io.on('connection', (socket) => {
    console.log(`[CONNECT] ${socket.id}`);
    let currentRoom = null;
    let currentUser = null;

    // ========== AUTH ==========
    socket.on('register', (data) => {
        const { username, password, nickname } = data;
        
        for (const user of users.values()) {
            if (user.username.toLowerCase() === username.toLowerCase()) {
                socket.emit('register-error', 'Имя пользователя уже занято');
                return;
            }
        }

        const userId = generateId();
        const userData = {
            id: userId,
            username: username.toLowerCase(),
            nickname: nickname || username,
            passwordHash: hashPassword(password),
            avatar: generateNeonAvatar(username),
            frameId: 'minimal',
            backgroundId: 'particles',
            customColor: '#00f5ff',
            createdAt: Date.now(),
            totalWatchTime: 0,
            reputation: 100,
            roomsVisited: 0,
            messagesSent: 0,
            isGuest: false,
            isOnline: true,
            socketId: socket.id
        };

        users.set(userId, userData);
        friends.set(userId, new Set());
        friendRequests.set(userId, new Set());
        reports.set(userId, []);

        socket.emit('register-success', { user: { ...userData, passwordHash: undefined } });
        console.log(`[REGISTER] ${username}`);
    });

    socket.on('login', (data) => {
        const { username, password } = data;
        const passwordHash = hashPassword(password);

        let foundUser = null;
        for (const user of users.values()) {
            if (user.username.toLowerCase() === username.toLowerCase() && 
                user.passwordHash === passwordHash) {
                foundUser = user;
                break;
            }
        }

        if (!foundUser) {
            socket.emit('login-error', 'Неверное имя пользователя или пароль');
            return;
        }

        foundUser.isOnline = true;
        foundUser.socketId = socket.id;
        currentUser = foundUser;

        socket.emit('login-success', { 
            user: { ...foundUser, passwordHash: undefined },
            friends: Array.from(friends.get(foundUser.id) || []),
            requests: Array.from(friendRequests.get(foundUser.id) || [])
        });
        console.log(`[LOGIN] ${foundUser.username}`);
    });

    socket.on('guest-login', () => {
        const guestId = 'guest-' + generateId().slice(0, 8);
        const guestData = {
            id: guestId,
            username: guestId,
            nickname: 'Гость-' + Math.floor(Math.random() * 9999),
            avatar: generateNeonAvatar(guestId),
            frameId: 'minimal',
            isGuest: true,
            isOnline: true,
            socketId: socket.id
        };

        users.set(guestId, guestData);
        currentUser = guestData;

        socket.emit('login-success', { 
            user: { ...guestData },
            isGuest: true
        });
        console.log(`[GUEST] ${guestData.nickname}`);
    });

    // ========== ROOMS ==========
    socket.on('create-room', (data) => {
        const { name, password, isPublic, category } = data;
        
        if (!currentUser) {
            socket.emit('room-error', 'Необходимо войти в аккаунт');
            return;
        }

        const roomId = generateRoomId();
        const inviteCode = generateInviteCode();

        const roomData = {
            id: roomId,
            name: name || `Комната ${roomId}`,
            password: password || null,
            isPublic: isPublic !== false,
            category: category || 'other',
            creatorId: currentUser.id,
            adminId: currentUser.id,
            inviteCode: inviteCode,
            users: new Map(),
            mutedUsers: new Set(),
            bannedUsers: new Set(),
            videoState: {
                url: '',
                title: '',
                currentTime: 0,
                isPlaying: false
            },
            createdAt: Date.now()
        };

        rooms.set(roomId, roomData);

        socket.emit('room-created', { 
            roomId, 
            inviteCode,
            inviteLink: `/?room=${roomId}&invite=${inviteCode}`
        });
        console.log(`[ROOM CREATE] ${roomId} by ${currentUser.username}`);
    });

    socket.on('join-room', (data) => {
        const { roomId, password, inviteCode } = data;
        
        if (!currentUser) {
            socket.emit('join-error', 'Необходимо войти');
            return;
        }

        const room = rooms.get(roomId);
        if (!room) {
            socket.emit('join-error', 'Комната не найдена');
            return;
        }

        if (room.bannedUsers.has(currentUser.id)) {
            socket.emit('join-error', 'Вы забанены в этой комнате');
            return;
        }

        if (room.password && room.password !== password) {
            socket.emit('join-error', 'Неверный пароль');
            return;
        }

        if (!room.isPublic && room.inviteCode !== inviteCode) {
            socket.emit('join-error', 'Требуется приглашение');
            return;
        }

        currentRoom = roomId;
        
        const userRoomData = {
            ...currentUser,
            isMuted: room.mutedUsers.has(currentUser.id),
            joinedAt: Date.now()
        };

        room.users.set(socket.id, userRoomData);
        socket.join(roomId);

        if (!currentUser.isGuest) {
            const user = users.get(currentUser.id);
            if (user) user.roomsVisited++;
        }

        socket.emit('joined-room', {
            roomId,
            room: {
                ...room,
                password: undefined,
                users: Array.from(room.users.values()).map(u => ({
                    id: u.id,
                    nickname: u.nickname,
                    avatar: u.avatar,
                    frameId: u.frameId,
                    isGuest: u.isGuest,
                    isAdmin: u.id === room.adminId,
                    isMuted: room.mutedUsers.has(u.id)
                }))
            },
            videoState: room.videoState,
            isAdmin: currentUser.id === room.adminId
        });

        socket.to(roomId).emit('user-joined', {
            user: {
                id: currentUser.id,
                nickname: currentUser.nickname + (currentUser.isGuest ? ' (Гость)' : ''),
                avatar: currentUser.avatar,
                frameId: currentUser.frameId,
                isGuest: currentUser.isGuest,
                isAdmin: currentUser.id === room.adminId
            },
            userCount: room.users.size
        });

        console.log(`[JOIN] ${currentUser.nickname} -> ${roomId}`);
    });

    socket.on('get-public-rooms', () => {
        const publicRooms = [];
        for (const room of rooms.values()) {
            if (room.isPublic && !room.password) {
                publicRooms.push({
                    id: room.id,
                    name: room.name,
                    category: room.category,
                    userCount: room.users.size,
                    videoTitle: room.videoState.title || 'Нет видео'
                });
            }
        }
        socket.emit('public-rooms', publicRooms);
    });

    socket.on('get-categories', () => {
        socket.emit('categories', CATEGORIES);
    });

    socket.on('get-avatar-frames', () => {
        socket.emit('avatar-frames', AVATAR_FRAMES);
    });

    socket.on('get-backgrounds', () => {
        socket.emit('backgrounds', PROFILE_BACKGROUNDS);
    });

    // ========== CHAT ==========
    socket.on('chat-message', (data) => {
        if (!currentRoom || !currentUser) return;

        const room = rooms.get(currentRoom);
        if (!room) return;

        if (room.mutedUsers.has(currentUser.id)) {
            socket.emit('chat-error', 'Вы замучены');
            return;
        }

        if (data.type === 'voice' && currentUser.isGuest) {
            socket.emit('chat-error', 'Гости не могут использовать голосовой чат. Создайте аккаунт!');
            return;
        }

        const messageData = {
            id: generateId(),
            username: currentUser.nickname + (currentUser.isGuest ? ' (Гость)' : ''),
            userId: currentUser.id,
            avatar: currentUser.avatar,
            frameId: currentUser.frameId,
            isGuest: currentUser.isGuest,
            isAdmin: currentUser.id === room.adminId,
            message: data.message,
            type: data.type || 'text',
            timestamp: Date.now()
        };

        if (!currentUser.isGuest) {
            const user = users.get(currentUser.id);
            if (user) user.messagesSent++;
        }

        io.to(currentRoom).emit('chat-message', messageData);
    });

    socket.on('send-reaction', (data) => {
        if (!currentRoom) return;
        
        const reaction = ANIMATED_EMOJIS.find(e => e.id === data.emojiId);
        if (!reaction) return;

        io.to(currentRoom).emit('reaction', {
            emoji: reaction.emoji,
            animation: reaction.animation,
            from: currentUser?.nickname || 'Unknown',
            timestamp: Date.now()
        });
    });

    // ========== VIDEO SYNC ==========
    socket.on('video-action', (data) => {
        if (!currentRoom) return;
        
        const room = rooms.get(currentRoom);
        if (!room) return;

        if (data.time !== undefined) room.videoState.currentTime = data.time;
        if (data.isPlaying !== undefined) room.videoState.isPlaying = data.isPlaying;
        if (data.url) {
            room.videoState.url = data.url;
            room.videoState.title = data.title || '';
            room.category = categorizeRoom(data.title);
        }

        socket.to(currentRoom).emit('video-sync', {
            action: data.action,
            time: data.time,
            isPlaying: data.isPlaying,
            url: data.url,
            title: data.title,
            userId: currentUser?.id
        });
    });

    socket.on('load-video', (data) => {
        if (!currentRoom || !currentUser) return;
        
        const room = rooms.get(currentRoom);
        if (!room) return;

        if (room.adminId !== currentUser.id) {
            socket.emit('video-error', 'Только админ может менять видео');
            return;
        }

        room.videoState.url = data.url;
        room.videoState.title = data.title || '';
        room.videoState.currentTime = 0;
        room.videoState.isPlaying = false;
        room.category = categorizeRoom(data.title);

        io.to(currentRoom).emit('video-loaded', {
            url: data.url,
            title: data.title,
            category: room.category,
            by: currentUser.nickname
        });
    });

    // ========== ADMIN CONTROLS ==========
    socket.on('mute-user', (data) => {
        if (!currentRoom || !currentUser) return;
        
        const room = rooms.get(currentRoom);
        if (!room || room.adminId !== currentUser.id) return;

        const targetUserId = data.userId;
        if (data.mute) {
            room.mutedUsers.add(targetUserId);
        } else {
            room.mutedUsers.delete(targetUserId);
        }

        io.to(currentRoom).emit('user-muted', {
            userId: targetUserId,
            muted: data.mute,
            by: currentUser.nickname
        });

        for (const [sid, user] of room.users) {
            if (user.id === targetUserId) {
                io.to(sid).emit('you-are-muted', { muted: data.mute });
                break;
            }
        }
    });

    socket.on('kick-user', (data) => {
        if (!currentRoom || !currentUser) return;
        
        const room = rooms.get(currentRoom);
        if (!room || room.adminId !== currentUser.id) return;

        const targetUserId = data.userId;
        
        for (const [sid, user] of room.users) {
            if (user.id === targetUserId) {
                io.to(sid).emit('kicked', { reason: data.reason || 'Исключён администратором' });
                room.users.delete(sid);
                io.sockets.sockets.get(sid)?.leave(currentRoom);
                break;
            }
        }

        io.to(currentRoom).emit('user-kicked', {
            userId: targetUserId,
            by: currentUser.nickname
        });
    });

    socket.on('ban-user', (data) => {
        if (!currentRoom || !currentUser) return;
        
        const room = rooms.get(currentRoom);
        if (!room || room.adminId !== currentUser.id) return;

        room.bannedUsers.add(data.userId);

        for (const [sid, user] of room.users) {
            if (user.id === data.userId) {
                io.to(sid).emit('banned', { reason: data.reason || 'Забанен администратором' });
                room.users.delete(sid);
                io.sockets.sockets.get(sid)?.leave(currentRoom);
                break;
            }
        }

        io.to(currentRoom).emit('user-banned', {
            userId: data.userId,
            by: currentUser.nickname
        });
    });

    socket.on('transfer-admin', (data) => {
        if (!currentRoom || !currentUser) return;
        
        const room = rooms.get(currentRoom);
        if (!room || room.adminId !== currentUser.id) return;

        room.adminId = data.newAdminId;
        io.to(currentRoom).emit('admin-transferred', {
            newAdminId: data.newAdminId,
            by: currentUser.nickname
        });
    });

    // ========== FRIENDS ==========
    socket.on('search-user', (data) => {
        const query = data.query.toLowerCase();
        const results = [];
        
        for (const user of users.values()) {
            if (!user.isGuest && (
                user.username.includes(query) || 
                user.nickname.toLowerCase().includes(query)
            )) {
                results.push({
                    id: user.id,
                    username: user.username,
                    nickname: user.nickname,
                    avatar: user.avatar,
                    frameId: user.frameId,
                    isOnline: user.isOnline
                });
            }
        }

        socket.emit('search-results', results.slice(0, 20));
    });

    socket.on('send-friend-request', (data) => {
        if (!currentUser || currentUser.isGuest) return;

        const targetId = data.userId;
        const targetRequests = friendRequests.get(targetId);
        
        if (targetRequests) {
            targetRequests.add(currentUser.id);
        }

        const targetUser = users.get(targetId);
        if (targetUser && targetUser.socketId) {
            io.to(targetUser.socketId).emit('friend-request', {
                from: {
                    id: currentUser.id,
                    nickname: currentUser.nickname,
                    avatar: currentUser.avatar
                }
            });
        }

        socket.emit('friend-request-sent', { userId: targetId });
    });

    socket.on('accept-friend-request', (data) => {
        if (!currentUser) return;

        const fromId = data.userId;
        const myFriends = friends.get(currentUser.id);
        const theirFriends = friends.get(fromId);
        const myRequests = friendRequests.get(currentUser.id);

        if (myFriends) myFriends.add(fromId);
        if (theirFriends) theirFriends.add(currentUser.id);
        if (myRequests) myRequests.delete(fromId);

        socket.emit('friend-request-accepted', { userId: fromId });

        const fromUser = users.get(fromId);
        if (fromUser && fromUser.socketId) {
            io.to(fromUser.socketId).emit('friend-request-accepted-by', {
                userId: currentUser.id,
                nickname: currentUser.nickname
            });
        }
    });

    socket.on('remove-friend', (data) => {
        if (!currentUser) return;

        const myFriends = friends.get(currentUser.id);
        const theirFriends = friends.get(data.userId);

        if (myFriends) myFriends.delete(data.userId);
        if (theirFriends) theirFriends.delete(currentUser.id);

        socket.emit('friend-removed', { userId: data.userId });
    });

    socket.on('get-friends', () => {
        if (!currentUser) return;

        const friendIds = Array.from(friends.get(currentUser.id) || []);
        const friendList = friendIds.map(id => {
            const user = users.get(id);
            return user ? {
                id: user.id,
                nickname: user.nickname,
                avatar: user.avatar,
                frameId: user.frameId,
                isOnline: user.isOnline
            } : null;
        }).filter(Boolean);

        socket.emit('friends-list', friendList);
    });

    // ========== PROFILE ==========
    socket.on('get-profile', (data) => {
        const userId = data.userId || currentUser?.id;
        if (!userId) return;

        const user = users.get(userId);
        if (!user) {
            socket.emit('profile-error', 'Пользователь не найден');
            return;
        }

        const profile = {
            ...user,
            passwordHash: undefined,
            socketId: undefined,
            isFriend: currentUser ? friends.get(currentUser.id)?.has(userId) : false,
            reports: reports.get(userId) || []
        };

        socket.emit('profile-data', profile);
    });

    socket.on('update-profile', (data) => {
        if (!currentUser) return;

        const user = users.get(currentUser.id);
        if (!user) return;

        if (data.nickname) user.nickname = data.nickname;
        if (data.avatar) user.avatar = data.avatar;
        if (data.frameId) user.frameId = data.frameId;
        if (data.backgroundId) user.backgroundId = data.backgroundId;
        if (data.customColor) user.customColor = data.customColor;

        socket.emit('profile-updated', { 
            user: { ...user, passwordHash: undefined, socketId: undefined } 
        });
    });

    socket.on('report-user', (data) => {
        if (!currentUser || currentUser.isGuest) return;

        const userReports = reports.get(data.userId) || [];
        userReports.push({
            from: currentUser.id,
            fromNickname: currentUser.nickname,
            reason: data.reason,
            timestamp: Date.now()
        });
        reports.set(data.userId, userReports);

        const targetUser = users.get(data.userId);
        if (targetUser) {
            targetUser.reputation = Math.max(0, targetUser.reputation - 10);
        }

        socket.emit('report-sent');
    });

    // ========== VIDEO SEARCH ==========
    socket.on('search-video', async (data) => {
        const query = data.query.toLowerCase();
        
        const results = [];
        
        results.push(
            { title: `${query} - Official Trailer`, source: 'youtube', url: `https://youtube.com/results?search_query=${encodeURIComponent(query)}` },
            { title: `${query} - Full Movie HD`, source: 'external', url: `https://www.google.com/search?q=${encodeURIComponent(query + ' смотреть онлайн')}` }
        );

        socket.emit('video-search-results', results);
    });

    // ========== WEBRTC SIGNALING ==========
    socket.on('voice-offer', (data) => {
        if (!currentRoom || !currentUser || currentUser.isGuest) return;
        socket.to(currentRoom).emit('voice-offer', { from: currentUser.id, offer: data.offer });
    });

    socket.on('voice-answer', (data) => {
        if (!currentRoom || !currentUser) return;
        socket.to(currentRoom).emit('voice-answer', { from: currentUser.id, answer: data.answer });
    });

    socket.on('voice-candidate', (data) => {
        if (!currentRoom || !currentUser) return;
        socket.to(currentRoom).emit('voice-candidate', { from: currentUser.id, candidate: data.candidate });
    });

    // ========== DISCONNECT ==========
    socket.on('disconnect', () => {
        console.log(`[DISCONNECT] ${socket.id}`);

        if (currentUser) {
            currentUser.isOnline = false;
            currentUser.socketId = null;
        }

        if (currentRoom) {
            const room = rooms.get(currentRoom);
            if (room) {
                room.users.delete(socket.id);
                socket.to(currentRoom).emit('user-left', {
                    userId: currentUser?.id,
                    nickname: currentUser?.nickname,
                    userCount: room.users.size
                });

                if (room.users.size === 0) {
                    setTimeout(() => {
                        if (room.users.size === 0) {
                            rooms.delete(currentRoom);
                            console.log(`[ROOM DELETE] ${currentRoom}`);
                        }
                    }, 5 * 60 * 1000);
                }
            }
        }
    });
});

// ==========================================
// REST API
// ==========================================

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', rooms: rooms.size, users: users.size });
});

app.get('/api/rooms', (req, res) => {
    const publicRooms = [];
    for (const room of rooms.values()) {
        if (room.isPublic && !room.password) {
            publicRooms.push({
                id: room.id,
                name: room.name,
                category: room.category,
                userCount: room.users.size,
                videoTitle: room.videoState.title || 'Нет видео'
            });
        }
    }
    res.json(publicRooms);
});

app.get('/api/categories', (req, res) => {
    res.json(CATEGORIES);
});

app.get('/api/avatar-frames', (req, res) => {
    res.json(AVATAR_FRAMES);
});

app.get('/api/backgrounds', (req, res) => {
    res.json(PROFILE_BACKGROUNDS);
});

app.get('/api/emojis', (req, res) => {
    res.json(ANIMATED_EMOJIS);
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

server.listen(PORT, () => {
    console.log('=' .repeat(60));
    console.log('🎬 WatchParty Server v2.0');
    console.log('=' .repeat(60));
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Features: Accounts, Rooms, Friends, Voice, Admin`);
    console.log('=' .repeat(60));
});
