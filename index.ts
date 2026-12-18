
import 'dotenv/config';
import express, { NextFunction, Request, response, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import type { Socket } from 'socket.io';
import { io as createSocket } from 'socket.io-client';

import Player from './src/player.js'
import Match, { findMatch, WinConditions } from './src/match.js'
import { verifyFormbarToken } from './src/formbarAuth.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const publicDir = path.join(__dirname, 'public')

const app = express();

const PORT = process.env.PORT || 3000;
const FORMBAR_FRONTEND = process.env.FORMBAR_FRONTEND as string
// Idk why but this stops that weird loop thing
const formbarApiUrl = new URL(process.env.FORMBAR_API as string)
if (formbarApiUrl.protocol === 'http:' && !['localhost', '127.0.0.1', '::1'].includes(formbarApiUrl.hostname)) {
    formbarApiUrl.protocol = 'https:'
}
const FORMBAR_API = `${formbarApiUrl.origin}${formbarApiUrl.pathname.replace(/\/+$/, '')}`
const THIS_URL = process.env.THIS_URL as string
const FORMBAR_API_KEY = process.env.FORMBAR_API_KEY || '' as string
const OAUTH_ENABLED = process.env.OAUTH_ENABLED?.toLowerCase() !== 'false'
const POOL_ID = process.env.POOL_ID || null
const PLAY_PRICE = process.env.PLAY_PRICE

const ADMIN_IDS = (process.env.ADMIN_IDS || '')
    .split(',')
    .map(id => Number(id.trim()))
    .filter(id => Number.isInteger(id) && id > 0)

const MAPMAKER_PIN = process.env.MAPMAKER_PIN?.trim() ?? ''
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
    maxHttpBufferSize: 25 * 1024 * 1024,
})

// Set EJS as the view engine
app.set('views', path.join(publicDir, 'views'))
app.set('view engine', 'ejs')
app.use(express.urlencoded({ extended: false }))

app.locals.oauthEnabled = OAUTH_ENABLED
app.locals.playPrice = PLAY_PRICE

app.use(express.static(publicDir))

type Callback = (data?: any) => any // Typescript annoying fr

async function loggedIn(req: Request, res: Response, next: Callback) {
    if (!OAUTH_ENABLED) return next()

    const oauthUrl = `${FORMBAR_FRONTEND}/oauth?redirectURL=${encodeURIComponent(`${THIS_URL}/login/callback`)}`
    const token = getCookieValue(req.headers.cookie, 'formbar_jwt')?.trim()
    if (!token) {
        return res.redirect(oauthUrl)
    }

    const user = await getFormbarUser(token)

    if (!user) return res.redirect(oauthUrl)

    return next()
}

app.get('/login/callback', (req, res) => {
    const token = req.query.token
    if (typeof token !== 'string' || !token.trim()) {
        console.warn('[oauth] Callback did not include a token')
        return res.status(400).send('Formbar OAuth callback did not include a token.')
    }

    res.cookie('formbar_jwt', token.trim(), {
        httpOnly: true,
        sameSite: 'lax',
        secure: new URL(THIS_URL).protocol === 'https:'
    })
    return res.redirect('/')
})

async function getFormbarUser(jwt: string) {
    const response = await fetch(`${FORMBAR_API}/user/me`, {
        method: 'GET',
        headers: {
            Authorization: `Bearer ${jwt}`
        }
    }).then(r => r.json())

    return response.success && response.data ? response.data : null
}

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


app.get('/', loggedIn, (req, res) => {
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

app.get('/pay', loggedIn, async (req, res) => {
    if (!OAUTH_ENABLED) return res.redirect('/')

    const token = getCookieValue(req.headers.cookie, 'formbar_jwt')
    if (token) {
        const user = await getFormbarUser(token)
        if (user && ADMIN_IDS.includes(Number(user.id))) {
            return res.redirect('/')
        }
    }

    const mode = req.query.mode === undefined ? 1 : Number(req.query.mode)
    const winCondition = typeof req.query.winCondition === 'string'
        ? req.query.winCondition as WinConditions
        : 'bomb'
    const matchIdProvided = req.query.id !== undefined
    const id = typeof req.query.id === 'string' && req.query.id.trim() !== ''
        ? Number(req.query.id)
        : null

    if (matchIdProvided && (!Number.isInteger(id) || id! < 0)) {
        return res.redirect('/')
    }

    if (!matchIdProvided && (!Number.isInteger(mode) || mode < 1 ||
        !['LMS', 'bomb', 'FFA'].includes(winCondition))) {
        return res.redirect('/')
    }

    const formAction = `/pay?mode=${encodeURIComponent(String(mode))}&winCondition=${encodeURIComponent(winCondition)}${matchIdProvided ? `&id=${encodeURIComponent(String(id))}` : ''}`
    return res.render('pay', { formAction })
})

app.post('/pay', async (req, res) => {
    if (!OAUTH_ENABLED) return res.redirect('/')

    const { pin } = req.body
    const mode = req.query.mode === undefined ? 1 : Number(req.query.mode)
    const matchIdProvided = req.query.id !== undefined
    const id = typeof req.query.id === 'string' && req.query.id.trim() !== ''
        ? Number(req.query.id)
        : null
    const winCondition = typeof req.query.winCondition === 'string'
        ? req.query.winCondition as WinConditions
        : 'bomb'

    if (matchIdProvided && (!Number.isInteger(id) || id! < 0)) {
        return res.redirect('/')
    }

    if (!matchIdProvided && (!Number.isInteger(mode) || mode < 1 ||
        !['LMS', 'bomb', 'FFA'].includes(winCondition))) {
        return res.redirect('/')
    }

    const token = getCookieValue(req.headers.cookie, 'formbar_jwt')
    if (!token) return res.redirect('/')

    const playerId = Number(getCookieValue(req.headers.cookie, 'id'))
    if (!Number.isInteger(playerId) || !players.some(player => player.id === playerId)) {
        return res.redirect('/')
    }

    const user = await getFormbarUser(token)
    if (!user) return res.redirect('/')

    if (ADMIN_IDS.includes(Number(user.id))) {
        const queued = matchIdProvided
            ? queueSpecific(playerId, id!)
            : queueMatch(playerId, mode, winCondition)

        if (!queued) return res.redirect('/')
        return res.redirect('/lobby')
    }

    const to = {
        'id': Number(POOL_ID),
        'type': 'pool',
        'request': {}
    }

    const from = {
        "id": Number(user.id),
        "type": "user",
        "offer": {
            "0": Number(PLAY_PRICE)
        },
        "pin": Number(pin)
    }

    const body = {
        to: to,
        from: from,
        reason: 'Rainbow 67 Payment'
    }

    console.log(body)

    const response = await fetch(`${FORMBAR_API}/exchanges`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)

    }).then(r => r.json())

    if (!response.success) {
        return res.redirect(`/pay?mode=${encodeURIComponent(String(mode))}&winCondition=${encodeURIComponent(winCondition)}${matchIdProvided ? `&id=${encodeURIComponent(String(id))}` : ''}`)
    }

    const queued = matchIdProvided
        ? queueSpecific(playerId, id!)
        : queueMatch(playerId, mode, winCondition)

    if (!Number.isFinite(playerId) || !queued) {
        return res.redirect('/')
    }

    return res.redirect('/lobby')
})

function queueMatch(playerId: number, mode: number, winCondition: WinConditions) {
    const player = players.find(p => p.id === playerId)
    if (!player) return false
    if (player.match) return true

    if (player.match || !mode) return
    let match = findMatch(mode, winCondition)
    if (match.join(player) && match.creator == 'unknown') match.creator = player.username || player.id

    return player.match !== null
}

function queueSpecific(playerId: number, matchId: number) {
    const player = players.find(p => p.id === playerId)
    if (!player) return false
    if (player.match) return player.match.id === matchId

    let match = matches.find(m => m.id === matchId)
    if (!match) return false
    match.join(player)

    return player.match !== null
}

app.get('/queue', loggedIn, async (req, res) => {
    const playerId = Number(getCookieValue(req.headers.cookie, 'id'))
    const mode = req.query.mode === undefined ? 1 : Number(req.query.mode)
    const winCondition = typeof req.query.winCondition === 'string'
        ? req.query.winCondition as WinConditions
        : 'bomb'
    const matchIdProvided = req.query.id !== undefined
    const matchId = typeof req.query.id === 'string' && req.query.id.trim() !== ''
        ? Number(req.query.id)
        : null

    if (matchIdProvided && (!Number.isInteger(matchId) || matchId! < 0)) {
        return res.redirect('/')
    }

    if (!matchIdProvided && (!Number.isInteger(mode) || mode < 1 ||
        !['LMS', 'bomb', 'FFA'].includes(winCondition))) {
        return res.redirect('/')
    }

    if (OAUTH_ENABLED) {
        const token = getCookieValue(req.headers.cookie, 'formbar_jwt')
        if (token) {
            const user = await getFormbarUser(token)
            if (user && ADMIN_IDS.includes(Number(user.id))) {
                const queued = matchIdProvided
                    ? queueSpecific(playerId, matchId!)
                    : queueMatch(playerId, mode, winCondition)

                if (!Number.isFinite(playerId) || !queued) return res.redirect('/')
                return res.redirect('/lobby')
            }
        }

        return res.redirect(`/pay?mode=${encodeURIComponent(String(mode))}&winCondition=${encodeURIComponent(winCondition)}${matchIdProvided ? `&id=${encodeURIComponent(String(matchId))}` : ''}`)
    }

    const queued = matchIdProvided
        ? queueSpecific(playerId, matchId!)
        : queueMatch(playerId, mode, winCondition)

    if (!Number.isFinite(playerId) || !queued) {
        return res.redirect('/')
    }

    return res.redirect('/lobby')
})

app.get('/lobby', loggedIn, (req, res) => {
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

app.get('/game', loggedIn, (req, res) => {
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

app.get('/mapMaker', loggedIn, (req, res) => {
    if (!hasValidMapMakerPin(req.headers.cookie)) {
        return res.redirect('/mapMaker/login')
    }

    res.render('mapMaker')
})

app.get('/mapMaker/login', loggedIn, (req, res) => {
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
    io.emit('match list', matches.filter(
        m => (m.waiting && m.players.length > 0) ||
            (m.winCondition == 'FFA' && m.players.length < m.mode)
    ).map(m => m.basicInfo()))
}

io.on('connection', (socket: Socket) => {
    let authenticated = false;
    let authTimeout: NodeJS.Timeout;

    // Ask client to authenticate
    socket.emit('auth');

    socket.once('auth', (rawId: number | string) => {
        const id = Number(rawId)
        if (!Number.isInteger(id) || id < 1) {
            socket.disconnect(true)
            return
        }

        // Ensure only one Player per id
        let player = players.find(p => p.id === id);
        if (!player) {
            player = new Player(id, socket, socket.data.formbarUser);
        } else {
            // If player was connected elsewhere, disconnect old socket
            if (player.socket && player.socket !== socket) {
                player.socket.disconnect(true);
            }
            player.socket = socket;
            player.active = true;
            if (socket.data.formbarUser) player.setFormbarUser(socket.data.formbarUser);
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
    })
})

httpServer.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
})
