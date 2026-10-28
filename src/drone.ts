import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";
import Player from "./player.js";

export default class Drone extends PhysicsObject {
    owner: Player

    camId: number

    speed: number = 10
    acceleration: number = 0.5

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match, owner: Player, camId: number) {
        super(x, y, floor, direction, startVelocity, match)

        this.camId = camId
        this.owner = owner

        this.type = 'drone'

        this.match.cameras.push(this)
        this.owner.ownedCams.push(this)
    }

    update() {
        super.update()

        if (!this.owner.inGame || !this.match) return
        if (this.owner.activeCam !== this.camId) return
        if (!this.onGround) return

        if (this.owner.keys.w && this.yVelocity > -this.speed) this.yVelocity -= this.acceleration
        if (this.owner.keys.a && this.xVelocity > -this.speed) this.xVelocity -= this.acceleration
        if (this.owner.keys.s && this.yVelocity < this.speed) this.yVelocity += this.acceleration
        if (this.owner.keys.d && this.xVelocity < this.speed) this.xVelocity += this.acceleration

        if (this.owner.keys[' ']) {
            this.zVelocity = 2
            this.onGround = false
        }
    }
}