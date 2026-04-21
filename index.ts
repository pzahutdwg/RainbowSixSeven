import express from 'express';
import path from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import Config from './src/config'
import Player from './src/player'
import Match from './src/match'

const app = express();
const PORT = process.env.PORT || 3000;
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer);


// Set EJS as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../public/views'));

// Serve static files (JS, CSS, etc.)
app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (req, res) => {
    res.render('index');
});

let players: Player[] = []
let matches: Match[] = []

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });

    socket.emit('auth');

    socket.once('auth', (id: number) => {
        if (players) {
            let foo = players.find(p => p.id == id)
            if (!foo) return new Player(id, socket);

            foo.socket = socket
        }
    })
});

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
