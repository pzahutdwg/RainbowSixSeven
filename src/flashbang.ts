import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";
import Player from "./player.js";

export default class FlashBang extends PhysicsObject {
    detonateTime: number = 3 * 1000
    maxRange: number = 1000

    type: string = 'flash'
    name = 'Flashbang'

    detonateTimeout: NodeJS.Timeout

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, floor, direction, startVelocity, match)

        this.detonateTimeout = setTimeout(() => this.detonate(), this.detonateTime)
    }

    detonate() {
        const walls = this.match.stories[this.floor]?.walls ?? []
        const players = this.match.players.filter((player: Player) =>
            !player.dead &&
            player.z === this.floor &&
            player.x !== null &&
            player.y !== null
        )

        for (const player of players) {
            const segment = {
                x1: this.x,
                y1: this.y,
                x2: player.x!,
                y2: player.y!
            }

            const blocked = walls.some(wall =>
                !wall.seeThrough && wall.entryTime(segment) !== null
            )

            if (blocked) continue

            const distanceToPlayer = Math.hypot(player.x! - this.x, player.y! - this.y)
            if (distanceToPlayer <= this.maxRange) player.flashBanged = 2.2 // Whiteness multiplier
        }

        const index = this.match.physicsObjects.indexOf(this)
        if (index !== -1) this.match.physicsObjects.splice(index, 1)
    }
}