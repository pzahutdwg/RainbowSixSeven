import Wall from "../src/wall.js"
import { SerializedBullet } from "../src/bullet.js"
import type { SerializedPlayer } from "../src/player.js"
import Bomb from "../src/bomb.js"
import FloorArea from "../src/floorArea.js"

export default interface GameState {
    defuserDropped: boolean
    defuserX: number
    defuserY: number
    defusing: boolean
    disablingDefuser: boolean
    defuserPlanted: boolean
    waiting: boolean
    players: SerializedPlayer[]
    playersInfo: any[]
    bullets: SerializedBullet[]
    walls: Wall[]
    bombs: Bomb[]
    floorAreas: FloorArea[]
    winner: SerializedPlayer | null
}
