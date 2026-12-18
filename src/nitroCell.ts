import { clearTimeout } from "node:timers";
import Grenade from "./grenade.js";
import Match from "./match.js";
import Player from "./player.js";

export default class NitroCell extends Grenade {
    owner: Player
    maxDamage: number = 400
    maxRange: number = 400

    destructible: boolean = true
    type: string = 'nitro'
    name = 'Nitro Cell'

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match, owner: Player) {
        super(x, y, z, floor, direction, startVelocity, match)

        this.owner = owner
        this.owner.canDetonateGadget = true

        clearTimeout(this.detonateTimeout)
    }

    update() {
        if (!this.hasImpacted) super.update()
    }
}