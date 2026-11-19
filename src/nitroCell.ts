import { clearTimeout } from "node:timers";
import Grenade from "./grenade.js";
import Match from "./match.js";
import Player from "./player.js";

export default class NitroCell extends Grenade {
    owner: Player
    activateKey: string

    maxDamage: number = 400
    maxRange: number = 400

    destructible: boolean = true
    type: string = 'nitro'
    name = 'Nitro Cell'

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match, owner: Player, activateKey: string) {
        super(x, y, z, floor, direction, startVelocity, match)

        this.owner = owner
        this.owner.canDetonateGadget = true
        this.activateKey = activateKey

        clearTimeout(this.detonateTimeout)
    }

    update() {
        if (!this.hasImpacted) super.update()

        if (this.owner.keys[this.activateKey]) {
            this.detonate()
            this.owner.canDetonateGadget = false
        }
    }
}