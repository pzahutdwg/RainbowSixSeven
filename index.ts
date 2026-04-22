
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

export let players: Player[] = []
export let matches: Match[] = []

function authPlayer(socket: Socket) {
    socket.emit('auth');

    let timeout: NodeJS.Timeout;

    // Store the listener so it can be removed
    const authListener = (id: number) => {
        let activePlayer: Player | undefined;

        if (players) {
            let foo = players.find(p => p.id == id)
            if (!foo) return new Player(id, socket);

            foo.socket = socket

            activePlayer = foo
        }

        if (timeout) clearTimeout(timeout);
        return activePlayer
    };

    socket.once('auth', authListener);

    timeout = setTimeout(() => {
        socket.off('auth', authListener);
        console.log('Auth timeout for socket:', socket.id);
        return null;
    }, 10 * 1000);
}

io.on('connection', (socket: Socket) => {
    console.log('A user connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });

    let activePlayer: Player | undefined | void

    while (!activePlayer) {
        activePlayer = authPlayer(socket)
    }

    // Now player has been authenticated

});

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
