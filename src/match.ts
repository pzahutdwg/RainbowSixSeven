import GameState from "./gameState.js"
import Player from "./player.js"

export default class Match {
    maxPlayers: number
    players: Player[]
    gameStateIntercal: NodeJS.Timeout | null = null

    constructor(maxPlayers: number) {
        this.maxPlayers = maxPlayers
        this.players = []
    }

    beginStateLoop() {
        this.gameStateIntercal = setInterval(() => {
            this.update()
            for (let player of this.players) {
                player.socket.emit('gameState', this.serialize())
            }
        })
    }

    update() {
        // Do stuff ig
    }
    
    serialize(): GameState {
        return {
            
        }
    }
}