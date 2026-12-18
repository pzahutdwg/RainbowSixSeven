import Grenade from "./grenade.js";
import Match from "./match.js";

export default class BreachingRound extends Grenade {
    detonateTime: number = 2 * 1000
    maxDamage: number = 50
    maxRange: number = 300

    detonating = false

    type = 'breachingRound'
    name = 'Breaching Round'

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, z, floor, direction, startVelocity, match)
        clearTimeout(this.detonateTimeout)
    }

    update() {
        if (!this.hasImpacted) super.update()

        if (this.hasImpacted && !this.detonating) {
            this.detonateTimeout = setTimeout(() => this.detonate(), this.detonateTime)
            this.detonating = true
        }
    }
}