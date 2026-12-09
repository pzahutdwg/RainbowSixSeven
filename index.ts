
import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import type { Socket } from 'socket.io';

import Player from './src/player.js'
import Match from './src/match.js'
import { verifyFormbarToken, type FormbarUser } from './src/formbarAuth.js'
import { extendPlayAccess, getPlayAccessUntil } from './src/playAccess.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const publicDir = path.join(__dirname, 'public')

const app = express();

const PORT = process.env.PORT || 3000;
const FORMBAR_OAUTH = process.env.FORMBAR_OAUTH || 'https://formbar.yorktechapps.com/oauth'
const formbarApiUrl = new URL(process.env.FORMBAR_API || 'https://formbar.yorktechapps.com/api')
if (formbarApiUrl.protocol === 'http:' && !['localhost', '127.0.0.1', '::1'].includes(formbarApiUrl.hostname)) {
    formbarApiUrl.protocol = 'https:'
}
const formbarApiPath = formbarApiUrl.pathname.replace(/\/+$/, '')
const FORMBAR_TRANSFER = new URL(`${formbarApiPath}/v1/digipogs/transfer`, formbarApiUrl.origin).toString()
const FORMBAR_CERTS = new URL('/certs', formbarApiUrl.origin).toString()
const thisUrl = new URL(process.env.THIS_URL || `http://localhost:${PORT}`)
if (['localhost', '127.0.0.1', '::1'].includes(thisUrl.hostname) && !thisUrl.port) {
    thisUrl.port = String(PORT)
}
const THIS_URL = thisUrl.toString().replace(/\/+$/, '')
const FORMBAR_API_KEY = process.env.FORMBAR_API_KEY || ''
export const OAUTH_ENABLED = process.env.OAUTH_ENABLED?.toLowerCase() !== 'false'
const POOL_ID = process.env.POOL_ID?.trim() || null
const PLAY_PRICE = Number(process.env.PLAY_PRICE ?? 0)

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
app.locals.playPrice = Number.isSafeInteger(PLAY_PRICE) && PLAY_PRICE > 0 ? PLAY_PRICE : 'not configured'

let cachedFormbarPublicKey: { key: string; expiresAt: number } | undefined
let formbarPublicKeyRequest: Promise<string> | undefined

function getFormbarPublicKey(): Promise<string> {
    if (cachedFormbarPublicKey && cachedFormbarPublicKey.expiresAt > Date.now()) {
        return Promise.resolve(cachedFormbarPublicKey.key)
    }

    if (!formbarPublicKeyRequest) {
        formbarPublicKeyRequest = (async () => {
            const response = await fetch(FORMBAR_CERTS)
            if (!response.ok) {
                throw new Error(`Formbar public key request failed with status ${response.status}`)
            }

            const result = await response.json() as { publicKey?: unknown }
            if (typeof result.publicKey !== 'string' || !result.publicKey.includes('BEGIN PUBLIC KEY')) {
                throw new Error('Formbar public key response was invalid')
            }

            cachedFormbarPublicKey = {
                key: result.publicKey,
                expiresAt: Date.now() + 5 * 60 * 1000
            }
            return result.publicKey
        })().finally(() => {
            formbarPublicKeyRequest = undefined
        })
    }

    return formbarPublicKeyRequest
}

async function getFormbarUser(token: string) {
    const publicKey = await getFormbarPublicKey()
    const user = verifyFormbarToken(token, publicKey)
    if (user) console.log(`[formbar] OAuth token verified for user ${user.id}`)
    return user
}

function formbarLoginUrl() {
    const loginUrl = new URL(FORMBAR_OAUTH)
    loginUrl.searchParams.set('redirectURL', `${THIS_URL}/login/callback`)
    return loginUrl.toString()
}

function setFormbarCookie(res: Response, token: string) {
    const secure = new URL(THIS_URL).protocol === 'https:' ? '; Secure' : ''
    res.setHeader('Set-Cookie', `formbar_jwt=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax${secure}`)
}

function clearFormbarCookie(res: Response) {
    const secure = new URL(THIS_URL).protocol === 'https:' ? '; Secure' : ''
    res.setHeader('Set-Cookie', `formbar_jwt=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`)
}

app.get('/login/callback', async (req, res, next) => {
    const token = typeof req.query.token === 'string' ? req.query.token : null
    console.log(`[oauth] Callback received; token present: ${Boolean(token)}`)
    if (!token) return res.status(400).send('Missing Formbar token')

    try {
        const user = await getFormbarUser(token)
        if (!user) return res.status(401).send('Invalid Formbar token')

        console.log(`Formbar login successful for user ${user.id}`)
        setFormbarCookie(res, token)
        return res.redirect('/')
    } catch (error) {
        console.error('[oauth] Callback token validation failed:', error)
        return next(error)
    }
})

async function requireFormbarLogin(req: Request, res: Response, next: NextFunction) {
    const token = getCookieValue(req.headers.cookie, 'formbar_jwt')
    if (!token) {
        const loginUrl = formbarLoginUrl()
        console.log(`[oauth] No Formbar cookie for ${req.method} ${req.path}; redirecting to ${loginUrl}`)
        return res.redirect(loginUrl)
    }

    try {
        const user = await getFormbarUser(token)
        if (!user) {
            const loginUrl = formbarLoginUrl()
            console.log(`[oauth] Formbar rejected cookie for ${req.method} ${req.path}; redirecting to ${loginUrl}`)
            clearFormbarCookie(res)
            return res.redirect(loginUrl)
        }

        console.log(`[oauth] Authenticated Formbar user ${user.id} for ${req.method} ${req.path}`)
        res.locals.formbarUser = user
        return next()
    } catch (error) {
        console.error(`[oauth] Authentication failed for ${req.method} ${req.path}:`, error)
        return next(error)
    }
}

if (OAUTH_ENABLED) {
    console.log(`[oauth] Enabled; OAuth URL: ${FORMBAR_OAUTH}; callback URL: ${THIS_URL}/login/callback`)
    console.log(`[formbar] Signing key URL: ${FORMBAR_CERTS}`)
    app.use(requireFormbarLogin)
} else {
    console.log('[oauth] Disabled by OAUTH_ENABLED')
}
app.use(express.static(publicDir))

async function payForPlayTime(formbarUser: FormbarUser, pin: unknown): Promise<number> {
    if (!Number.isSafeInteger(PLAY_PRICE) || PLAY_PRICE <= 0) {
        throw new Error('Play price is not configured. Please contact the server administrator.')
    }
    if (!POOL_ID || !Number.isSafeInteger(Number(POOL_ID)) || Number(POOL_ID) < 0) {
        throw new Error('The Digipog payment pool is not configured. Please contact the server administrator.')
    }
    if (!FORMBAR_API_KEY) {
        throw new Error('Digipog payments are not configured. Please contact the server administrator.')
    }

    const pinString = typeof pin === 'number' ? String(pin) : pin
    if (typeof pinString !== 'string' || !/^\d+$/.test(pinString) || !Number.isSafeInteger(Number(pinString))) {
        throw new Error('Enter your numeric Formbar Digipog PIN.')
    }

    const response = await fetch(FORMBAR_TRANSFER, {
        method: 'POST',
        headers: {
            API: FORMBAR_API_KEY,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from: formbarUser.id,
            to: { id: Number(POOL_ID), type: 'pool' },
            amount: PLAY_PRICE,
            pin: Number(pinString),
            reason: 'Purchased 5 minutes of play time for Rainbow Six Seven.'
        })
    })

    let responseBody: unknown
    try {
        responseBody = await response.json()
    } catch {
        throw new Error(`Formbar returned an invalid payment response (HTTP ${response.status}).`)
    }
    if (typeof responseBody !== 'object' || responseBody === null || Array.isArray(responseBody)) {
        throw new Error(`Formbar returned an invalid payment response (HTTP ${response.status}).`)
    }
    const result = responseBody as {
        success?: unknown
        message?: unknown
        error?: unknown
        data?: { success?: unknown; message?: unknown }
    }

    if (!response.ok || result.success !== true || result.data?.success !== true) {
        const message = typeof result.data?.message === 'string'
            ? result.data.message
            : typeof result.message === 'string'
                ? result.message
                : typeof result.error === 'string'
                    ? result.error
                    : `Formbar payment failed (HTTP ${response.status}).`
        throw new Error(message)
    }

    return extendPlayAccess(formbarUser.id)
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

if (OAUTH_ENABLED) {
    io.use(async (socket, next) => {
        const token = getCookieValue(socket.handshake.headers.cookie, 'formbar_jwt')
        if (!token) return next(new Error('Formbar login required'))

        try {
            const user = await getFormbarUser(token)
            if (!user) return next(new Error('Invalid Formbar token'))

            socket.data.formbarUser = user
            return next()
        } catch (error) {
            return next(error instanceof Error ? error : new Error(String(error)))
        }
    })
}

export let players: Player[] = []
export let matches: Match[] = []

export function sendMatches() {
    io.emit('match list', matches.filter(m => m.waiting || (m.winCondition == 'FFA' && m.players.length < m.mode) && m.players.length > 0).map(m => m.basicInfo()))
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
        const formbarUser = socket.data.formbarUser as FormbarUser | undefined
        if (OAUTH_ENABLED && formbarUser) {
            socket.emit('playTime', getPlayAccessUntil(formbarUser.id))
        }
        socket.on('payForPlayTime', async (pin: unknown) => {
            if (!OAUTH_ENABLED || !formbarUser) {
                socket.emit('paymentResult', { success: false, message: 'Sign in with Formbar to pay.' })
                return
            }

            try {
                const paidUntil = await payForPlayTime(formbarUser, pin)
                socket.emit('paymentResult', { success: true, paidUntil })
            } catch (error) {
                const message = error instanceof Error ? error.message : 'Payment could not be completed.'
                console.error(`[payment] Digipog payment failed for Formbar user ${formbarUser.id}:`, error)
                socket.emit('paymentResult', { success: false, message })
            }
        })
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
