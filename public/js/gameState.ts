import Wall from "./wall.js"
import SerializedBullet from "../../src/bullet.js"
import type Player from "./player.js"

export default interface GameState {
    waiting: boolean
    players: Player[]
    team1: Player[]
    team2: Player[]
    bullets: SerializedBullet[]
    walls: Wall[]
    winner: Player
}
