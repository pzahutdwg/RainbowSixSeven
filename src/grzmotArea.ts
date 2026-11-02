import EffectRadius from "./effectRadius.js"
import Match from "./match.js";
import PhysicsObject from "./physicsObject.js";

export default class GrzmotArea extends EffectRadius {
    object: PhysicsObject
    constructor(x: number, y: number, z: number, match: Match, object: PhysicsObject) {
        super(x, y, z, 300, match)

        this.object = object
    }

    update() {
        if (this.object.disabled) return

        const playersInRange = this.getPlayers()

        if (playersInRange.length >= 1) {
            if (playersInRange.some(p => p.team === 'team1')) {
                playersInRange.forEach(p => p.flashBanged = 1.5)
                this.object.remove()
                this.remove()
            }
        }
    }
}