import EffectRadius from "./effectRadius.js"
import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";

export default class GrizmotArea extends EffectRadius {
    object: PhysicsObject
    constructor(x: number, y: number, z: number, match: Match, object: PhysicsObject) {
        super(x, y, z, 300, match)

        this.object = object
    }

    update() {
        const playersInRange = this.getPlayers().filter(p => p.team === 'team1')

        if (playersInRange.length >= 1) {
            playersInRange.forEach(p => p.flashBanged = 1.5)
            this.object.remove()
            this.remove()
        }
    }
}