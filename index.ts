
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import type { Socket } from 'socket.io';

import Config from './src/config.js'
import Player from './src/player.js'
import Match from './src/match.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const publicDir = path.join(__dirname, 'public')

const app = express();
const PORT = process.env.PORT || 3000;
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer);

// Set EJS as the view engine
app.set('views', path.join(publicDir, 'views'))
app.set('view engine', 'ejs')
app.use(express.static(publicDir))


app.get('/', (req, res) => {
    res.render('index');
});

// Helper to get player by cookie id
function getPlayerById(id: number) {
    return players.find(p => p.id == id);
}

app.get('/game', (req, res) => {
    // Get id from cookie
    let id = req.headers.cookie?.split(';').find(c => c.trim().startsWith('id='));
    if (id) {
        id = id.split('=')[1];
        const player = getPlayerById(Number(id));
        if (player) {
            return res.render('game');
        }
    }
    res.redirect('/');
});

export let players: Player[] = [];
export let matches: Match[] = [];

io.on('connection', (socket: Socket) => {
    let authenticated = false;
    let authTimeout: NodeJS.Timeout;

    // Ask client to authenticate
    socket.emit('auth');

    socket.once('auth', (id: number) => {
        let player = players.find(p => p.id == id);
        if (!player) {
            player = new Player(id, socket);
            players.push(player);
        } else {
            player.socket = socket;
            player.setupListeners()
        }
        authenticated = true;
        console.log(`Player authenticated with id ${id}`);
        clearTimeout(authTimeout);
    });

    // Timeout if not authenticated in 10s
    authTimeout = setTimeout(() => {
        if (!authenticated) {
            socket.disconnect(true);
            console.log('Auth timeout for socket:', socket.id);
        }
    }, 10 * 1000);

    socket.on('disconnect', () => {
        // Remove player on disconnect
        for (let player of players) {
            if (player.socket.id === socket.id) {
                players.splice(players.indexOf(player), 1);
            }
        }
        console.log('User disconnected:', socket.id);
    });
});

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
