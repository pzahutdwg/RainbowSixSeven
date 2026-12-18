import EffectRadius from "./effectRadius.js";
import Match from "./match.js";

export default class BarbedWire extends EffectRadius {
    type: string = 'barbed wire'

    maxSpeed: number = 20
    radius: number = 100

    name = 'Barbed Wire'

    constructor(x: number, y: number, z: number, match: Match) {
        super(x, y, z, 150, match)
    }

    update() {
        for (let player of this.getPlayers().filter(p => p.team === 'team1')) {
            if (Math.abs(player.xVel) > this.maxSpeed) {
                player.xVel *= 0.7
            }

            if (Math.abs(player.yVel) > this.maxSpeed) {
                player.yVel *= 0.7
            }
        }
    }

}