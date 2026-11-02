import Player from "./player.js";
import Gun from "./gun.js";
import Wall from "./wall.js";
import PhysicsObject from "./physicsObject.js";

interface Segment {
    x1: number
    y1: number
    x2: number
    y2: number
}

function intersectsPlayer(player: Player, segment: Segment) {
    if (!Number.isFinite(player.x) || !Number.isFinite(player.y)) return
    // 1. Get vector components
    const dx = segment.x2 - segment.x1;
    const dy = segment.y2 - segment.y1;

    // 2. Find the dot product t (normalized projection length)
    // t = [(cx-x1)*dx + (cy-y1)*dy] / length_squared
    let t = ((player.x! - segment.x1) * dx + (player.y! - segment.y1) * dy) / (dx * dx + dy * dy);

    // 3. Clamp t to the range [0, 1] to stay on the segment
    t = Math.max(0, Math.min(1, t));

    // 4. Find the closest point on the segment
    const closestX = segment.x1 + t * dx;
    const closestY = segment.y1 + t * dy;

    // 5. Calculate distance from closest point to player center
    const distDX = player.x! - closestX;
    const distDY = player.y! - closestY;
    const distanceSquared = distDX * distDX + distDY * distDY;

    // 6. Intersection occurs if distance is within the radius
    return distanceSquared <= (50 ** 2);
} // Thank you random from stack <3


function intersectsObject(object: PhysicsObject, segment: Segment) {
    if (!object.destructible) return
    if (!Number.isFinite(object.x) || !Number.isFinite(object.y)) return
    // 1. Get vector components
    const dx = segment.x2 - segment.x1;
    const dy = segment.y2 - segment.y1;

    // 2. Find the dot product t (normalized projection length)
    // t = [(cx-x1)*dx + (cy-y1)*dy] / length_squared
    let t = ((object.x! - segment.x1) * dx + (object.y! - segment.y1) * dy) / (dx * dx + dy * dy);

    // 3. Clamp t to the range [0, 1] to stay on the segment
    t = Math.max(0, Math.min(1, t));

    // 4. Find the closest point on the segment
    const closestX = segment.x1 + t * dx;
    const closestY = segment.y1 + t * dy;

    // 5. Calculate distance from closest point to object center
    const distDX = object.x! - closestX;
    const distDY = object.y! - closestY;
    const distanceSquared = distDX * distDX + distDY * distDY;

    // 6. Intersection occurs if distance is within the radius
    return distanceSquared <= (20 ** 2);
} // Thank you random from stack <3

// Returns true if a segment (x1,y1)-(x2,y2) intersects an axis-aligned rectangle {xMin, yMin, xMax, yMax}
function intersectsRectangle(segment: Segment, rect: { xMin: number, yMin: number, xMax: number, yMax: number }) {
    // Liang-Barsky algorithm for segment-rectangle intersection
    let { x1, y1, x2, y2 } = segment;
    let { xMin, yMin, xMax, yMax } = rect;

    // Check if either endpoint is inside the rectangle
    if (
        (x1 >= xMin && x1 <= xMax && y1 >= yMin && y1 <= yMax) ||
        (x2 >= xMin && x2 <= xMax && y2 >= yMin && y2 <= yMax)
    ) {
        return true;
    }

    // Check intersection with each rectangle edge
    const edges = [
        { x1: xMin, y1: yMin, x2: xMax, y2: yMin }, // top
        { x1: xMax, y1: yMin, x2: xMax, y2: yMax }, // right
        { x1: xMax, y1: yMax, x2: xMin, y2: yMax }, // bottom
        { x1: xMin, y1: yMax, x2: xMin, y2: yMin }, // left
    ];
    for (const edge of edges) {
        if (intersectsSegment(segment, edge)) return true;
    }
    return false;
}

function entryTime(segment: Segment, rect: { xMin: number, yMin: number, xMax: number, yMax: number }) {
    const dx = segment.x2 - segment.x1
    const dy = segment.y2 - segment.y1
    let entry = 0
    let exit = 1

    const boundaries: Array<[number, number]> = [
        [-dx, segment.x1 - rect.xMin],
        [dx, rect.xMax - segment.x1],
        [-dy, segment.y1 - rect.yMin],
        [dy, rect.yMax - segment.y1]
    ]

    for (const [p, q] of boundaries) {
        if (p === 0) {
            if (q < 0) return null
            continue
        }

        const ratio = q / p
        if (p < 0) entry = Math.max(entry, ratio)
        else exit = Math.min(exit, ratio)

        if (entry > exit) return null
    }

    return entry
}

// Helper: segment-segment intersection (copied from above)
function intersectsSegment(a: Segment, b: Segment) {
    const orientation = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
        const value = (y2 - y1) * (x3 - x2) - (x2 - x1) * (y3 - y2)
        if (value === 0) return 0
        return value > 0 ? 1 : 2
    }
    const onSegment = (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => {
        return x >= Math.min(x1, x2) && x <= Math.max(x1, x2) &&
            y >= Math.min(y1, y2) && y <= Math.max(y1, y2)
    }
    const o1 = orientation(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1)
    const o2 = orientation(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2)
    const o3 = orientation(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1)
    const o4 = orientation(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2)
    if (o1 !== o2 && o3 !== o4) return true
    if (o1 === 0 && onSegment(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1)) return true
    if (o2 === 0 && onSegment(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2)) return true
    if (o3 === 0 && onSegment(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1)) return true
    if (o4 === 0 && onSegment(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2)) return true
    return false
}

export default class Bullet {
    direction: number
    velocity: number

    closeDamage: number
    farDamage: number
    maximumEffectiveRange: number

    x: number
    y: number
    z: number

    queueRemove = false

    lastX: number
    lastY: number

    lifetime: number = 0

    owner: Player
    id: number

    fromGun: Gun

    constructor(x: number, y: number, z: number, direction: number, velocity: number, closeDamage: number, farDamage: number, maximumEffectiveRange: number, owner: Player, fromGun: Gun) {
        this.x = x
        this.y = y
        this.z = z
        this.lastX = x
        this.lastY = y

        this.closeDamage = closeDamage
        this.farDamage = farDamage
        this.maximumEffectiveRange = maximumEffectiveRange

        this.direction = direction
        this.velocity = velocity
        this.fromGun = fromGun

        this.owner = owner
        this.owner.match!.bullets.push(this)
        this.owner.match!.bulletIterator++
        this.id = this.owner.match!.bulletIterator
    }

    update() {
        if (this.queueRemove) return this.remove()

        this.lifetime++
        this.lastX = this.x
        this.lastY = this.y

        let damage = this.closeDamage
        let range = this.lifetime * this.velocity * (.45 / 100)
        let closeRange = range <= this.maximumEffectiveRange
        if (!closeRange) damage = this.farDamage

        this.x += Math.cos(this.direction) * this.velocity
        this.y += Math.sin(this.direction) * this.velocity

        const walls = this.owner.match!.stories[this.z]!.walls
        const segment = this.toSegment()
        let hitWall: Wall | null = null
        let closestEntry = Infinity

        for (const wall of walls) {
            if (wall.seeThrough) continue

            const entry = entryTime(segment, wall.toRectangle())
            if (entry !== null && entry < closestEntry) {
                closestEntry = entry
                hitWall = wall
            }
        }

        for (let player of this.owner.match!.players.filter(p => !p.dead)) {
            if (player === this.owner || player.z !== this.z) continue // You can't shoot yourself or players on a different floor

            if (intersectsPlayer(player, segment)) {
                // Do not damage a player if a wall is between the bullet and player.
                const dx = segment.x2 - segment.x1
                const dy = segment.y2 - segment.y1
                const playerEntry = ((player.x! - segment.x1) * dx + (player.y! - segment.y1) * dy) / (dx * dx + dy * dy)
                if (hitWall && closestEntry <= playerEntry) continue

                player.health -= damage
                if (player.health <= 0) player.deaths++; this.owner.kills++
                return this.remove()

            }
        }

        for (let object of this.owner.match!.physicsObjects.filter(o => o.destructible)) {
            if (object.floor !== this.z) continue // You can't shoot yourself or objects on a different floor

            if (intersectsObject(object, segment)) {
                // Do not damage a object if a wall is between the bullet and object.
                const dx = segment.x2 - segment.x1
                const dy = segment.y2 - segment.y1
                const objectEntry = ((object.x! - segment.x1) * dx + (object.y! - segment.y1) * dy) / (dx * dx + dy * dy)
                if (hitWall && closestEntry <= objectEntry) continue

                object.disabled = true
                object.remove()
                return this.remove()

            }
        }

        if (!hitWall) return

        if (!hitWall.destructible) {
            this.x = segment.x1 + closestEntry * (segment.x2 - segment.x1)
            this.y = segment.y1 + closestEntry * (segment.y2 - segment.y1)
            return this.queueRemove = true
        }

        let rand = Math.ceil(Math.random() * this.fromGun.destruction)
        if (!closeRange) rand = Math.round(rand / 4) // Do less damage when shooting at walls from out of range

        for (let i = 0; i < rand; i++) {
            const replacementWalls = hitWall.shotAt(segment)
            const index = walls.indexOf(hitWall)

            const wallBroke = replacementWalls.length !== 1 || replacementWalls[0] !== hitWall

            if (index !== -1 && wallBroke) {
                walls.splice(index, 1, ...replacementWalls)
                this.owner.match?.players.forEach(p => p.receivedMap = false)
            }
        }

        return
    }

    remove() {
        const index = this.owner.match!.bullets.indexOf(this)
        if (index > -1) {
            this.owner.match!.bullets.splice(index, 1)
        }
    }

    toSegment() {
        return { x1: this.lastX, y1: this.lastY, x2: this.x, y2: this.y }
    }

    serialize() {
        return { lastX: this.lastX, lastY: this.lastY, x: this.x, y: this.y, id: this.id }
    }
}

export interface SerializedBullet {
    lastX: number
    lastY: number
    x: number
    y: number
    id: number
}