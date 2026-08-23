import Wall from "./wall.js"
import SerializedBullet from "../../src/bullet.js"
import type Player from "./player.js"
import Bomb from "./bomb.js"
import FloorArea from "./floorArea.js"

export default interface GameState {
    defuserDropped: boolean
    defuserX: number
    defuserY: number
    waiting: boolean
    players: Player[]
    playersInfo: any[]
    bullets: SerializedBullet[]
    walls: Wall[]
    bombs: Bomb[]
    floorAreas: FloorArea[]
    winner: Player
}
