import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";
import Player from "./player.js";

export default class BlackEye extends PhysicsObject {
    owner: Player

    camId: number

    type: string = 'blackEye'
    name = 'Black Eye'
    destructible: boolean = true

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match, owner: Player, camId: number) {
        super(x, y, floor, direction, startVelocity, match)

        this.camId = camId
        this.owner = owner

        this.match.cameras.push(this)
        this.owner.ownedCams.push(this)
    }

    update() {
        if (!this.hasImpacted) super.update()

        if (!this.owner.inGame || !this.match) return
        if (this.owner.activeCam !== this.camId) return
        if (!this.onGround) return
    }

    remove() {
        if (this.owner.activeCam === this.camId) {
            this.owner.activeCam = null
        }

        this.owner.ownedCams.splice(this.owner.ownedCams.indexOf(this), 1)
        this.owner.match!.cameras.splice(this.owner.match!.cameras.indexOf(this), 1)

        super.remove()
    }
}