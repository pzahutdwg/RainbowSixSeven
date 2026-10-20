import FloorLink from "../shared/floorLink.js"
import Config from "./config.js"
import Match from "./match.js"

export default class PhysicsObject {
    x: number
    y: number
    z: number

    xVelocity: number
    yVelocity: number
    zVelocity: number = 3

    onGround: boolean = false
    hasTouchedGround: boolean = false

    rollSpeedMultiplier: number = 0.7

    floor: number

    match: Match

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match) {
        this.x = x
        this.y = y
        this.z = z
        this.floor = floor
        this.xVelocity = Math.cos(direction) * startVelocity
        this.yVelocity = Math.sin(direction) * startVelocity

        this.match = match

        match.physicsObjects.push(this)
    }

    update() {
        const nextX = this.x + this.xVelocity
        const nextY = this.y + this.yVelocity
        const movement = { x1: this.x, y1: this.y, x2: nextX, y2: nextY }
        const walls = this.match.stories[this.floor]?.walls ?? []
        let hitWall = null
        let hitTime = Infinity

        for (const wall of walls) {
            const entry = wall.entryTime(movement)
            if (entry !== null && entry < hitTime) {
                hitWall = wall
                hitTime = entry
            }
        }

        if (hitWall) {
            const hitX = this.x + (nextX - this.x) * hitTime
            const hitY = this.y + (nextY - this.y) * hitTime
            const rectangle = hitWall.toRectangle()
            const distances = {
                left: Math.abs(hitX - rectangle.xMin),
                right: Math.abs(hitX - rectangle.xMax),
                top: Math.abs(hitY - rectangle.yMin),
                bottom: Math.abs(hitY - rectangle.yMax)
            }
            const closestDistance = Math.min(
                distances.left,
                distances.right,
                distances.top,
                distances.bottom
            )

            this.x = hitX
            this.y = hitY
            if (distances.left === closestDistance || distances.right === closestDistance) {
                this.xVelocity *= -1
                this.xVelocity *= 0.6
                this.x = distances.left === closestDistance
                    ? rectangle.xMin - 0.001
                    : rectangle.xMax + 0.001
            }
            if (distances.top === closestDistance || distances.bottom === closestDistance) {
                this.yVelocity *= -1
                this.yVelocity *= 0.6
                this.y = distances.top === closestDistance
                    ? rectangle.yMin - 0.001
                    : rectangle.yMax + 0.001
            }
        } else {
            this.x = nextX
            this.y = nextY
        }
        this.z += this.zVelocity

        if (this.z <= 0) {
            if (this.onGround) {
                this.xVelocity *= 0.95
                this.yVelocity *= 0.95
            }

            this.onGround = true
            this.z = 0

            const linker = this.match.stories[this.floor]!.floorLinks.find((fl: FloorLink) =>
                this.x / Config.gridCellSize >= fl.x1 && this.x / Config.gridCellSize <= fl.x2 &&
                this.y / Config.gridCellSize >= fl.y1 && this.y / Config.gridCellSize <= fl.y2
            )

            if (linker && this.z <= 0) {
                this.floor = linker.linkedTo
                this.z = 5 //! Max z
            }

            if (!this.hasTouchedGround) {
                this.xVelocity *= this.rollSpeedMultiplier
                this.yVelocity *= this.rollSpeedMultiplier
            }

            this.hasTouchedGround = true
        }

        this.zVelocity -= 0.2 //! GRAVITY WOW!


    }
}
