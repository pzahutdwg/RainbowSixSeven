import { clearInterval } from "node:timers";
import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";
import Player from "./player.js";

export default class Candela extends PhysicsObject {
    detonateTime: number = 3 * 1000
    maxRange: number = 1000

    type = 'candela'
    name = 'Candela'

    detonateTimeout: NodeJS.Timeout
    detonations: number = 0
    detonationInterval = 1000 * 0.3

    detonateInterval: NodeJS.Timeout | null = null

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, floor, direction, startVelocity, match)

        this.detonateTimeout = setTimeout(() => this.beginDetonate(), this.detonateTime)
    }

    beginDetonate() {
        this.detonateInterval = setInterval(() => this.detonate(), this.detonationInterval)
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
            if (distanceToPlayer <= this.maxRange) {
                if (player.operator!.name === 'Yang') {
                    player.flashBanged += 0.1
                } else {
                    player.flashBanged += 0.75
                    player.flashBanged = Math.min(player.flashBanged, 3)
                }
            }
        }

        this.detonations++

        if (this.detonations >= 7) {
            clearInterval(this.detonateInterval!)
            this.remove()
        }
    }
}