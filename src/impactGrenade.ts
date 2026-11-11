import Grenade from "./grenade.js";
import Match from "./match.js";

export default class ImpactGrenade extends Grenade {
    maxDamage: number = 50
    maxRange: number = 300

    type: string = 'impact'
    name = 'Impact Grenade'

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, z, floor, direction, startVelocity, match)

        clearTimeout(this.detonateTimeout)
    }

    update() {
        super.update()

        if (this.hasImpacted) this.detonate()
    }
}