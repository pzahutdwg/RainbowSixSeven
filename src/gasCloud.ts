import EffectRadius from "./effectRadius.js";
import Match from "./match.js";

export default class GasCloud extends EffectRadius {
    clearTime: number = 7 * 1000
    clearTimeout: NodeJS.Timeout | null = null

    type: string = 'z8'

    constructor(x: number, y: number, z: number, match: Match) {
        super(x, y, z, 400, match)

        this.clearTimeout = setTimeout(() => this.remove(), this.clearTime)
    }

    update() {
        for (let player of this.getPlayers()) {
            if (player.operator!.name !== 'Smoker') player.health -= 0.7
        }
    }
}