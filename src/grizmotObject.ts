import GrizmotArea from "./grizmotArea.js";
import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";

export default class GrizmotObject extends PhysicsObject {
    deployed: boolean = false
    type: string = 'grizmot'

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, floor, direction, startVelocity, match)

        this.destructible = true
    }

    update() {
        if (!this.hasImpacted) super.update()

        else if (!this.deployed) {
            new GrizmotArea(this.x, this.y, this.floor, this.match, this)
            this.deployed = true
        }
    }
}