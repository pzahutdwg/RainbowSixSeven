import GasCloud from "./gasCloud.js";
import Match from "./match.js";
import NitroCell from "./nitroCell.js";
import Player from "./player.js";

export default class Z8Projectile extends NitroCell {
    owner: Player
    activateKey: string

    destructible: boolean = true
    type: string = 'z8'
    name = 'Compound Z8'

    constructor(x: number, y: number, z: number, floor: number, direction: number, startVelocity: number, match: Match, owner: Player, activateKey: string) {
        super(x, y, z, floor, direction, startVelocity, match, owner, activateKey)

        this.owner = owner
        this.activateKey = activateKey

        this.owner.canDetonateUtil = true

        clearTimeout(this.detonateTimeout)
    }

    update() {
        if (!this.hasImpacted) super.update()

        if (this.owner.keys[this.activateKey]) this.detonate()
    }

    detonate() {
        this.owner.canDetonateUtil = false
        new GasCloud(this.x, this.y, this.floor, this.match)
        this.remove()
    }
}