import Match from "./match.js"

export default class EffectRadius {
    type: string = 'any'

    radius: number

    x: number
    y: number
    z: number

    match: Match

    constructor(x: number, y: number, z: number, radius: number, match: Match) {
        this.x = x
        this.y = y
        this.z = z
        this.radius = radius
        this.match = match

        this.match.effects.push(this)
    }

    update() { }

    getPlayers() {
        let players = []

        for (let player of this.match.players) {
            if (!player.match) continue
            if (player.dead) continue
            if (player.z !== this.z) continue
            if (Math.hypot(player.x! - this.x, player.y! - this.y) < this.radius) players.push(player)
        }

        return players
    }

    remove() {
        if (!this.match) return

        const effects = this.match.effects
        if (!effects) return

        const index = effects.indexOf(this)
        if (index >= 0) effects.splice(index, 1)
    }

    serialize(): SerializedEffect {
        return {
            x: this.x,
            y: this.y,
            z: this.z,
            radius: this.radius,
            type: this.type
        }
    }
}

export interface SerializedEffect {
    x: number
    y: number
    z: number
    radius: number
    type: string
}