import GrizmotArea from "./grizmotArea.js";
import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";

export default class GrizmotObject extends PhysicsObject {
    deployed: boolean = false
    type: string = 'grizmot'

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, floor, direction, startVelocity, match)
    }

    update() {
        if (!this.hasImpacted) super.update()
        else {
            if (this.deployed) return

            new GrizmotArea(this.z, this.y, this.floor, this.match, this)
        }
    }
}