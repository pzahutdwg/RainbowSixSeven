
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import type { Socket } from 'socket.io';

import Config from './src/config.js'
import Player from './src/player.js'
import Match from './src/match.js'
import Map from './src/map.js';
import saveMap from './src/saveMap.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const publicDir = path.join(__dirname, 'public')

const app = express();
const PORT = process.env.PORT || 3000;
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
    maxHttpBufferSize: 25 * 1024 * 1024,
});

// Set EJS as the view engine
app.set('views', path.join(publicDir, 'views'))
app.set('view engine', 'ejs')
app.use(express.static(publicDir))


app.get('/', (req, res) => {
    // Redirect to game if player is already in an active game
    let id = req.headers.cookie?.split(';').find(c => c.trim().startsWith('id='))

    if (id) {
        id = id.split('=')[1]
        const player = getPlayerById(Number(id))

        if (player) {

            if (player.inGame) return res.redirect('/game')
            else if (player.match) return res.redirect('/lobby')

        }
    }

    res.render('index')
})

app.get('/lobby', (req, res) => {
    // Redirect to game if player is already in an active game
    let id = req.headers.cookie?.split(';').find(c => c.trim().startsWith('id='))

    if (id) {
        id = id.split('=')[1]
        const player = getPlayerById(Number(id))

        if (!player || !player.match) return res.redirect('/')

        if (player && player.inGame) {
            return res.redirect('/game')
        }

    }

    res.render('lobby')
})

// Helper to get player by cookie id
function getPlayerById(id: number) {
    return players.find(p => p.id == id);
}

app.get('/game', (req, res) => {
    // Get id from cookie
    let id = req.headers.cookie?.split(';').find(c => c.trim().startsWith('id='))

    if (id) {
        id = id.split('=')[1];
        const player = getPlayerById(Number(id))

        if (!player || !player.match) return res.redirect('/')

        if (player) {
            if (player.inGame) {
                return res.render('game')
            } else if (player.match) {
                return res.redirect('lobby')
            }
        }
    }
    res.redirect('/')
})

app.get('/mapMaker', (req, res) => {
    res.render('mapMaker')
})

export let players: Player[] = [];
export let matches: Match[] = [];

io.on('connection', (socket: Socket) => {
    let authenticated = false;
    let authTimeout: NodeJS.Timeout;

    // Ask client to authenticate
    socket.emit('auth');

    socket.once('auth', (id: number) => {
        // Ensure only one Player per id
        let player = players.find(p => p.id == id);
        if (!player) {
            player = new Player(id, socket);
        } else {
            // If player was connected elsewhere, disconnect old socket
            if (player.socket && player.socket !== socket) {
                player.socket.disconnect(true);
            }
            player.socket = socket;
            player.active = true;
            player.setupListeners();

            // If player is in a match, update the match's player reference
            if (player.match) {
                const idx = player.match.players.findIndex(p => p.id === player?.id);
                if (idx !== -1) {
                    player.match.players[idx] = player;
                }
            }
        }

        authenticated = true;
        player.active = true;
        player.socket.emit('you', player.serialize());
        console.log(`Player authenticated with id ${id}`);
        io.emit('playersOnline', players.filter(p => p.active).length);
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
        let player = players.find(p => p.socket === socket);
        if (player) {
            player.active = false;
        }
        io.emit('playersOnline', players.filter(p => p.active).length);
    });

    socket.on('saveMap', (map: Map, ack?: (response: { ok: boolean; error?: string }) => void) => {
        try {
            saveMap(map)
            ack?.({ ok: true })
        } catch (error) {
            console.error('Failed to save map:', error)
            ack?.({ ok: false, error: error instanceof Error ? error.message : 'Unknown save error' })
        }
    })

    socket.on('requestMap', (name: string) => {
        const requestedName = String(name ?? '').trim();

        if (!requestedName) {
            socket.emit('loadMap', null);
            return;
        }

        const mapsDir = path.join(process.cwd(), 'maps');
        const normalizedName = path.basename(requestedName);
        const candidates = normalizedName.endsWith('.json')
            ? [normalizedName]
            : [normalizedName, `${normalizedName}.json`];

        const mapPath = candidates
            .map(candidate => path.join(mapsDir, candidate))
            .find(candidatePath => fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile());

        if (!mapPath) {
            socket.emit('loadMap', null);
            return;
        }

        try {
            const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
            socket.emit('loadMap', mapData);
        } catch (error) {
            console.error(`Failed to read map at ${mapPath}:`, error);
            socket.emit('loadMap', null);
        }
    })
});

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
