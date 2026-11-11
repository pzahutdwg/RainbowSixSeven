import GrzmotArea from "./grzmotArea.js";
import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";

export default class GrzmotObject extends PhysicsObject {
    deployed: boolean = false
    type: string = 'grzmot'

    name = 'Grzmot Mine'

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, floor, direction, startVelocity, match)

        this.destructible = true
    }

    update() {
        if (!this.hasImpacted) super.update()

        else if (!this.deployed) {
            new GrzmotArea(this.x, this.y, this.floor, this.match, this)
            this.deployed = true
        }
    }
}