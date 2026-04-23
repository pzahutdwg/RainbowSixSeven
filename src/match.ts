import { matches } from "../index.js"
import Config from "./config.js"
import GameState from "./gameState.js"
import Player from "./player.js"

export default class Match {
    mode: number
    players: Player[]
    gameStateInterval: NodeJS.Timeout | null = null
    waiting: boolean

    constructor(mode: number) {
        this.mode = mode
        this.players = []
        this.waiting = true
        matches.push(this)
    }

    join(player: Player) {
        this.players.push(player)
        player.socket.emit('joined')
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

export function findMatch(mode: number): Match {
    // Find a match that isn't full and is the right kind and is still waiting to start
    let foo = matches.find(m => m.mode == mode && m.waiting && m.players.length < m.mode * 2)

    if (!foo) foo = new Match(mode) // Make a new match if none found
    return foo
}