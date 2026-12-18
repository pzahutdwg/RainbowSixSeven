import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import test from 'node:test'
import { verifyFormbarToken } from '../src/formbarAuth.js'

function generateKeyPair() {
    return generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    })
}

const keyPair = generateKeyPair()

function createToken(
    payload: Record<string, unknown>,
    { alg = 'RS256', privateKey = keyPair.privateKey }: { alg?: string; privateKey?: string } = {}
) {
    const header = Buffer.from(JSON.stringify({ alg, typ: 'JWT' })).toString('base64url')
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
    const content = `${header}.${body}`
    const signature = sign('RSA-SHA256', Buffer.from(content), privateKey).toString('base64url')
    return `${content}.${signature}`
}

test('accepts a valid Formbar RS256 access token', () => {
    const now = Math.floor(Date.now() / 1000)
    const token = createToken({ id: 42, iat: now, exp: now + 1800 })

    assert.deepEqual(verifyFormbarToken(token, keyPair.publicKey), { id: 42 })
})

test('rejects expired, stale, and not-yet-valid tokens', () => {
    const now = Math.floor(Date.now() / 1000)

    assert.equal(verifyFormbarToken(createToken({ id: 42, iat: now, exp: now - 1 }), keyPair.publicKey), null)
    assert.equal(verifyFormbarToken(createToken({ id: 42, iat: now - 32 * 60 }), keyPair.publicKey), null)
    assert.equal(verifyFormbarToken(createToken({ id: 42, iat: now, nbf: now + 60 }), keyPair.publicKey), null)
})

test('rejects unsupported algorithms and invalid signatures', () => {
    const now = Math.floor(Date.now() / 1000)
    const otherKey = generateKeyPair()

    assert.equal(verifyFormbarToken(createToken({ id: 42, iat: now }, { alg: 'HS256' }), keyPair.publicKey), null)
    assert.equal(verifyFormbarToken(createToken({ id: 42, iat: now }, { privateKey: otherKey.privateKey }), keyPair.publicKey), null)
})
