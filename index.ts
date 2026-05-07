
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
        if (player && player.inGame) {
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
            // Update socket and active flag
            player.socket = socket;
            player.active = true;
            player.setupListeners();

            // If player is in a match, update the match's player reference
            if (player.match) {
                // Find the player in the match and update the reference
                const idx = player.match.players.findIndex(p => p.id === player!.id);
                if (idx !== -1) {
                    player.match.players[idx] = player;
                }
            }
        }

        authenticated = true;
        player.socket.emit('you', player.serialize())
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
        console.log('User disconnected:', socket.id);
        let foo = players.find(p => p.socket == socket)
        if (foo) {
            foo.active = false
        }
    });
});

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
