export const PLAY_ACCESS_DURATION_MS = 5 * 60 * 1000

const accessExpiresAt = new Map<string, number>()

export function getPlayAccessUntil(formbarUserId: string | number): number {
    return accessExpiresAt.get(String(formbarUserId)) ?? 0
}

export function hasPlayAccess(formbarUserId: string | number, now = Date.now()): boolean {
    return getPlayAccessUntil(formbarUserId) > now
}

export function extendPlayAccess(formbarUserId: string | number, now = Date.now()): number {
    const expiresAt = Math.max(now, getPlayAccessUntil(formbarUserId)) + PLAY_ACCESS_DURATION_MS
    accessExpiresAt.set(String(formbarUserId), expiresAt)
    return expiresAt
}
