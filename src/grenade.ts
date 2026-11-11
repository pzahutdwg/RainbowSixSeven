import type Match from "./match.js"
import PhysicsObject from "./physicsObject.js"
import Player from "./player.js"
import Config from "./config.js"

export default class Grenade extends PhysicsObject {

    detonateTime: number = 4 * 1000
    maxDamage: number = 200
    maxRange: number = 400

    detonateTimeout: NodeJS.Timeout

    name = 'Grenade'

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, floor, direction, startVelocity, match)

        this.type = 'grenade'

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
            const damage = Math.max(0, this.maxDamage * (1 - distanceToPlayer / this.maxRange))
            player.health -= damage
        }

        let wallDestroyed = false
        for (const wall of [...walls]) {
            if (!wall.destructible || wall.seeThrough) continue

            for (let cellX = wall.x1; cellX <= wall.x2; cellX++) {
                for (let cellY = wall.y1; cellY <= wall.y2; cellY++) {
                    const cellCenterX = (cellX + 0.5) * Config.gridCellSize
                    const cellCenterY = (cellY + 0.5) * Config.gridCellSize
                    const distanceToCell = Math.hypot(cellCenterX - this.x, cellCenterY - this.y)

                    if (distanceToCell > this.maxRange / 2) continue

                    const currentWall = walls.find(candidate =>
                        candidate.destructible &&
                        !candidate.seeThrough &&
                        cellX >= candidate.x1 && cellX <= candidate.x2 &&
                        cellY >= candidate.y1 && cellY <= candidate.y2
                    )
                    if (!currentWall) continue

                    const replacementWalls = currentWall.breakCell(cellX, cellY)
                    const index = walls.indexOf(currentWall)
                    if (index === -1) continue

                    walls.splice(index, 1, ...replacementWalls)
                    wallDestroyed = true
                }
            }
        }

        if (wallDestroyed) {
            this.match.players.forEach(player => player.receivedMap = false)
        }

        const index = this.match.physicsObjects.indexOf(this)
        if (index !== -1) this.match.physicsObjects.splice(index, 1)
    }
}