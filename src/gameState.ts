import type { SerializedPlayer } from "./player.js"

export default interface GameState {
    waiting: boolean
    players: SerializedPlayer[]
    team1: SerializedPlayer[]
    team2: SerializedPlayer[]
}