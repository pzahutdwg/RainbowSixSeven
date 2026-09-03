
import 'dotenv/config';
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
app.use(express.urlencoded({ extended: false }))
app.use(express.static(publicDir))

const MAPMAKER_PIN = process.env.MAPMAKER_PIN?.trim() ?? ''

function getCookieValue(cookieHeader: string | undefined, key: string) {
    if (!cookieHeader) return null

    const match = cookieHeader
        .split(';')
        .map(c => c.trim())
        .find(c => c.startsWith(`${key}=`))

    if (!match) return null

    const [, ...valueParts] = match.split('=')
    return decodeURIComponent(valueParts.join('='))
}

function hasValidMapMakerPin(cookieHeader: string | undefined) {
    if (!MAPMAKER_PIN) return false
    const submittedPin = getCookieValue(cookieHeader, 'mapmaker_pin')
    return submittedPin === MAPMAKER_PIN
}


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
    if (!hasValidMapMakerPin(req.headers.cookie)) {
        return res.redirect('/mapMaker/login')
    }

    res.render('mapMaker')
})

app.get('/mapMaker/login', (req, res) => {
    if (!MAPMAKER_PIN) {
        return res.status(503).send('Map maker PIN is not configured on the server.')
    }

    if (hasValidMapMakerPin(req.headers.cookie)) {
        return res.redirect('/mapMaker')
    }

    return res.send(`<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Map Maker PIN</title>
</head>
<body style="font-family: sans-serif; max-width: 420px; margin: 48px auto; padding: 0 16px;">
    <h1>Enter Map Maker PIN</h1>
    <form method="post" action="/mapMaker/login">
        <input name="pin" type="password" placeholder="PIN" autofocus required>
        <button type="submit">Unlock</button>
    </form>
</body>
</html>`)
})

app.post('/mapMaker/login', (req, res) => {
    if (!MAPMAKER_PIN) {
        return res.status(503).send('Map maker PIN is not configured on the server.')
    }

    const body = req.body as { pin?: unknown }
    const submittedPin = String(body.pin ?? '').trim()

    if (submittedPin !== MAPMAKER_PIN) {
        return res.status(401).send('Invalid PIN. <a href="/mapMaker/login">Try again</a>')
    }

    const encodedPin = encodeURIComponent(submittedPin)
    res.setHeader('Set-Cookie', `mapmaker_pin=${encodedPin}; Path=/; HttpOnly; SameSite=Lax`)
    return res.redirect('/mapMaker')
})

app.post('/mapMaker/logout', (req, res) => {
    res.setHeader('Set-Cookie', 'mapmaker_pin=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
    return res.redirect('/')
})

export let players: Player[] = []
export let matches: Match[] = []

export function sendMatches() {
    io.emit('match list', matches.filter(m => m.waiting).map(m => m.basicInfo()))
}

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
            player.resetSocketListeners();
            player.socket.emit('you', player.serialize())
            player.receivedMap = false

            // If player is in a match, update the match's player reference
            if (player.match) {
                const idx = player.match.players.findIndex(p => p.id === player?.id);
                if (idx !== -1) {
                    player.match.players[idx] = player;
                }
                // Send full game state on reconnection
                player.socket.emit('gameState', player.match.serializeFor(player));
            }
        }

        authenticated = true;
        player.active = true;
        player.socket.emit('you', player.serialize());
        console.log(`Player authenticated with id ${id}`);
        io.emit('playersOnline', players.filter(p => p.active).length);
        sendMatches()
        clearTimeout(authTimeout);
    });

    // Timeout if not authenticated in 10s
    authTimeout = setTimeout(() => {
        if (!authenticated) {
            socket.disconnect(true);
        }
    }, 10 * 1000);

    socket.on('disconnect', () => {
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
        console.log('requesting map')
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
            socket.emit('loadMap', mapData as Map);
        } catch (error) {
            console.error(`Failed to read map at ${mapPath}:`, error);
            socket.emit('loadMap', null);
        }
    })
});

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
