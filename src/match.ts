import Player from "./player.js"

export default class Match {
    maxPlayers: number
    players: Player[]

    constructor(maxPlayers: number) {
        this.maxPlayers = maxPlayers
        this.players = []
    }
}