import type Player from "./player.js"

export default interface GameState {
    waiting: boolean
    players: Player[]
    team1: Player[]
    team2: Player[]
}