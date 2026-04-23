import Config from "./config.js"
import GameState from "./gameState.js"
import Player from "./player.js"

export default class Match {
    maxPlayers: number
    players: Player[]
    gameStateInterval: NodeJS.Timeout | null = null
    waiting: boolean

    constructor(maxPlayers: number) {
        this.maxPlayers = maxPlayers
        this.players = []
        this.waiting = true
    }

    beginStateLoop() {
        this.gameStateInterval = setInterval(() => {
            this.update()
            for (let player of this.players) {
                player.socket.emit('gameState', this.serialize())
            }
        }, Config.relayMs)
    }

    update() {
        // Do stuff ig
    }
    
    serialize(): GameState {
        return {
            waiting: this.waiting,
            players: this.players.map(p => p.serialize())
        }
    }
}