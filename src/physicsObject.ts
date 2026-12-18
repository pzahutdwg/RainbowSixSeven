import FloorLink from "../shared/floorLink.js"
import Config from "./config.js"
import FloorArea from "./floorArea.js"
import Match from "./match.js"

export default class PhysicsObject {
    x: number
    y: number
    z: number = 5

    type: string = 'any'
    name: string = 'basic'

    destructible: boolean = false
    disabled: boolean = false

    xVelocity: number
    yVelocity: number
    zVelocity: number = 1.5

    rotation: number
    rotationSpeed: number = Math.random()

    maxZ: number = 40
    lowWallHeight: number = 5

    hasImpacted: boolean = false

    onGround: boolean = false
    hasTouchedGround: boolean = false

    rollSpeedMultiplier: number = 0.7

    floor: number

    match: Match

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match) {
        this.x = x
        this.y = y

        this.floor = floor
        this.xVelocity = Math.cos(direction) * startVelocity
        this.yVelocity = Math.sin(direction) * startVelocity
        this.rotation = direction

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

        for (const wall of walls.filter(w =>
            (!(w.destructible && w.seeThrough) && this.z >= this.lowWallHeight) || this.z < this.lowWallHeight
        )) {
            const entry = wall.entryTime(movement)
            if (entry !== null && entry < hitTime) {
                hitWall = wall
                hitTime = entry
            }
        }

        if (hitWall) {
            this.hasImpacted = true
            this.rotationSpeed /= 2
            this.xVelocity *= 0.8
            this.yVelocity *= 0.8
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

        const linker = this.match.stories[this.floor]!.floorLinks.find((fl: FloorLink) =>
            this.x / Config.gridCellSize >= fl.x1 && this.x / Config.gridCellSize <= fl.x2 &&
            this.y / Config.gridCellSize >= fl.y1 && this.y / Config.gridCellSize <= fl.y2
        )

        if (linker) {
            if (linker.linkedTo > this.floor) {
                this.z = 0
            } else {
                this.z = this.maxZ
            }

            this.floor = linker.linkedTo
        }


        if (this.z <= 0) {

            const onFloorArea = intersectsFloorAreas(this.x, this.y, this.match.stories[this.floor]!.floorAreas)

            if (onFloorArea) {

                this.hasImpacted = true
                this.rotationSpeed = 0
                if (this.onGround) {
                    this.xVelocity *= 0.95
                    this.yVelocity *= 0.95
                }

                this.onGround = true
                this.z = 0

                if (!this.hasTouchedGround) {
                    this.xVelocity *= this.rollSpeedMultiplier
                    this.yVelocity *= this.rollSpeedMultiplier
                }

                this.hasTouchedGround = true
            } else {
                this.z = this.maxZ - 1
                this.floor = Math.max(0, this.floor - 1)
            }
        }

        if (this.z >= this.maxZ) {
            this.z = this.maxZ
            this.zVelocity = -this.zVelocity
            this.hasImpacted = true
        }

        if (this.onGround) {
            const rollingSpeed = Math.hypot(this.xVelocity, this.yVelocity)
            if (rollingSpeed > 0) {
                this.rotation = Math.atan2(this.yVelocity, this.xVelocity)
            }
        } else {
            this.rotation += this.rotationSpeed
        }

        this.zVelocity -= 0.1 //! GRAVITY WOW!
    }

    remove() {
        const index = this.match.physicsObjects.indexOf(this)
        if (index !== -1) this.match.physicsObjects.splice(index, 1)
    }

    serialize() {
        return {
            x: this.x,
            y: this.y,
            z: this.z,
            floor: this.floor,
            type: this.type,
            rotation: this.rotation
        }
    }
}

function intersectsFloorAreas(
    x: number,
    y: number,
    floorAreas: FloorArea[]
): boolean {
    return floorAreas.some(floorArea => {
        const xMin = floorArea.x1 * Config.gridCellSize
        const xMax = (floorArea.x2 + 1) * Config.gridCellSize
        const yMin = floorArea.y1 * Config.gridCellSize
        const yMax = (floorArea.y2 + 1) * Config.gridCellSize

        return x <= xMax && x >= xMin &&
            y <= yMax && y >= yMin
    })
}
