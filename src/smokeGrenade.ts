import Grenade from "./grenade.js";
import Match from "./match.js";
import SmokeCloud from "./smokeCloud.js";

export default class SmokeGrenade extends Grenade {
    type = 'smoke'
    name = 'Smoke Grenade'

    constructor(x: number, y: number, floor: number, direction: number, startVelocity: number, match: Match) {
        super(x, y, 20, floor, direction, startVelocity, match)
    }

    detonate() {
        new SmokeCloud(this.x, this.y, this.floor, 500, this.match)
        this.remove()
    }
}