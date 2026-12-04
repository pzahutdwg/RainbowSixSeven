import { verify as verifySignature } from 'node:crypto'

export type FormbarUser = {
    id: string | number
    displayName: string
}

function parseJwtPart(part: string): Record<string, unknown> | null {
    try {
        const parsed: unknown = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'))
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
        return parsed as Record<string, unknown>
    } catch {
        return null
    }
}

export function verifyFormbarToken(token: string, publicKey: string): FormbarUser | null {
    const parts = token.split('.')
    if (token.length > 8192 || parts.length !== 3 || parts.some(part => !part)) return null

    const [encodedHeader, encodedPayload, encodedSignature] = parts
    if (!encodedHeader || !encodedPayload || !encodedSignature) return null

    const header = parseJwtPart(encodedHeader)
    const payload = parseJwtPart(encodedPayload)
    if (header?.alg !== 'RS256' || !payload) return null
    if (typeof payload.id !== 'string' && typeof payload.id !== 'number') return null
    const displayName = typeof payload.displayName === 'string' && payload.displayName.trim()
        ? payload.displayName.trim()
        : String(payload.id)

    const now = Math.floor(Date.now() / 1000)
    if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) ||
        payload.iat > now + 60 || now - payload.iat > 31 * 60) return null
    if (payload.exp !== undefined &&
        (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || now >= payload.exp)) return null
    if (payload.nbf !== undefined &&
        (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf) || now < payload.nbf)) return null

    const signedContent = Buffer.from(`${encodedHeader}.${encodedPayload}`)
    const signature = Buffer.from(encodedSignature, 'base64url')
    if (!verifySignature('RSA-SHA256', signedContent, publicKey, signature)) return null

    return { id: payload.id, displayName }
}
