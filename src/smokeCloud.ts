import EffectRadius from "./effectRadius.js";
import Match from "./match.js";

export default class SmokeCloud extends EffectRadius {
    type = 'smoke'

    constructor(x: number, y: number, z: number, radius: number, match: Match) {
        super(x, y, z, radius, match)
    }

    update() {
        for (let player of this.match.players) player.inSmoke = false

        for (let player of this.getPlayers()) {
            player.inSmoke = true
        }
    }
}