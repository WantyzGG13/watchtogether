const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Store rooms and users
const rooms = new Map();

// Generate unique room ID
function generateRoomId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    let currentRoom = null;
    let userData = null;

    socket.on('create-room', (data) => {
        const roomId = generateRoomId();
        
        rooms.set(roomId, {
            users: new Map(),
            videoState: {
                url: '',
                currentTime: 0,
                isPlaying: false
            }
        });
        
        socket.emit('room-created', { roomId });
        console.log(`Room created: ${roomId}`);
    });

    socket.on('join-room', (data) => {
        const { roomId, username, userId } = data;
        
        if (!rooms.has(roomId)) {
            rooms.set(roomId, {
                users: new Map(),
                videoState: {
                    url: '',
                    currentTime: 0,
                    isPlaying: false
                }
            });
        }
        
        const room = rooms.get(roomId);
        
        userData = {
            socketId: socket.id,
            username: username,
            userId: userId
        };
        currentRoom = roomId;
        
        room.users.set(socket.id, userData);
        socket.join(roomId);
        
        socket.emit('video-state', room.videoState);
        
        socket.to(roomId).emit('user-joined', {
            username: username,
            userId: userId,
            userCount: room.users.size
        });
        
        const existingUsers = [];
        room.users.forEach((user, sid) => {
            if (sid !== socket.id) {
                existingUsers.push(user);
            }
        });
        socket.emit('existing-users', existingUsers);
        
        console.log(`${username} joined room ${roomId} (${room.users.size} users)`);
    });

    socket.on('chat-message', (data) => {
        if (!currentRoom) return;
        
        const messageData = {
            username: data.username,
            message: data.message,
            userId: data.userId,
            timestamp: Date.now()
        };
        
        io.to(currentRoom).emit('chat-message', messageData);
    });

    socket.on('video-action', (data) => {
        if (!currentRoom) return;
        
        const room = rooms.get(currentRoom);
        
        if (data.time !== undefined) {
            room.videoState.currentTime = data.time;
        }
        if (data.isPlaying !== undefined) {
            room.videoState.isPlaying = data.isPlaying;
        }
        if (data.url) {
            room.videoState.url = data.url;
        }
        
        socket.to(currentRoom).emit('video-sync', {
            action: data.action,
            time: data.time,
            isPlaying: data.isPlaying,
            userId: data.userId
        });
    });

    socket.on('video-loaded', (data) => {
        if (!currentRoom) return;
        
        const room = rooms.get(currentRoom);
        room.videoState.url = data.url;
        room.videoState.currentTime = 0;
        room.videoState.isPlaying = false;
        
        socket.to(currentRoom).emit('video-loaded', {
            url: data.url,
            userId: data.userId
        });
    });

    socket.on('voice-offer', (data) => {
        if (!currentRoom) return;
        
        socket.to(currentRoom).emit('voice-offer', {
            from: data.userId,
            offer: data.offer
        });
    });

    socket.on('voice-answer', (data) => {
        if (!currentRoom) return;
        
        socket.to(currentRoom).emit('voice-answer', {
            from: data.userId,
            answer: data.answer
        });
    });

    socket.on('voice-candidate', (data) => {
        if (!currentRoom) return;
        
        socket.to(currentRoom).emit('voice-candidate', {
            from: data.userId,
            candidate: data.candidate
        });
    });

    socket.on('voice-join', (data) => {
        if (!currentRoom) return;
        
        socket.to(currentRoom).emit('voice-user-joined', {
            userId: data.userId,
            username: userData?.username
        });
    });

    socket.on('voice-leave', (data) => {
        if (!currentRoom) return;
        
        socket.to(currentRoom).emit('voice-user-left', {
            userId: data.userId
        });
    });

    socket.on('get-rooms', () => {
        const roomList = [];
        rooms.forEach((room, roomId) => {
            roomList.push({
                roomId,
                userCount: room.users.size
            });
        });
        socket.emit('rooms-list', roomList);
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        
        if (currentRoom && rooms.has(currentRoom)) {
            const room = rooms.get(currentRoom);
            
            if (room.users.has(socket.id)) {
                const user = room.users.get(socket.id);
                room.users.delete(socket.id);
                
                socket.to(currentRoom).emit('user-left', {
                    username: user.username,
                    userId: user.userId,
                    userCount: room.users.size
                });
                
                if (room.users.size === 0) {
                    rooms.delete(currentRoom);
                    console.log(`Room ${currentRoom} deleted (empty)`);
                }
                
                console.log(`${user.username} left room ${currentRoom} (${room.users.size} users remaining)`);
            }
        }
    });
});

app.get('/api/rooms', (req, res) => {
    const roomList = [];
    rooms.forEach((room, roomId) => {
        roomList.push({
            roomId,
            userCount: room.users.size,
            videoUrl: room.videoState.url
        });
    });
    res.json(roomList);
});

app.get('/api/room/:roomId', (req, res) => {
    const room = rooms.get(req.params.roomId.toUpperCase());
    if (room) {
        res.json({
            roomId: req.params.roomId,
            userCount: room.users.size,
            videoState: room.videoState
        });
    } else {
        res.status(404).json({ error: 'Room not found' });
    }
});

app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        rooms: rooms.size,
        uptime: process.uptime()
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

server.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('WatchParty Server');
    console.log('='.repeat(50));
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`\nTo access from other devices:`);
    console.log(`  - Same network: http://YOUR_LOCAL_IP:${PORT}`);
    console.log(`  - Internet: Use ngrok (see TUNNEL.md)`);
    console.log('='.repeat(50));
});
