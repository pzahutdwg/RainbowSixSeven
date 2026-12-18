import Wall from './wall.js'
import { SerializedBullet } from "../src/bullet.js"
import SerializedPlayer from './serializedPlayer.js'
import Bomb from "../src/bomb.js"
import FloorArea from "../src/floorArea.js"
import PlayerInfo from './playerInfo.js'
import Story from './story.js'
import { MapInfo, OperatorInfo } from './info.js'
import { SerializedEffect } from '../src/effectRadius.js'
import { WinConditions } from '../src/match.js'

export default interface GameState {
    physicsObjects: Array<{
        x: number
        y: number
        z: number
        floor: number
        type: string
        rotation: number
    }>
    effects: SerializedEffect[]
    creator: string | number
    timeCreated: string
    id: number
    defuserDropped: boolean
    defuserX: number
    defuserY: number
    defuserZ: number
    defusing: boolean
    disablingDefuser: boolean
    defuserPlanted: boolean
    waiting: boolean
    players: SerializedPlayer[]
    playersInfo: PlayerInfo[]
    bullets: SerializedBullet[]
    stories: Story[]
    winner: SerializedPlayer | null
    team1Points: number
    team2Points: number
    roundsCompleted: number
    roundNumber: number
    roundWinner: 'team1' | 'team2' | null
    roundTransition: boolean
    teamSwitchRequests: Array<{ id: number, username: string }>
    teamsSwitched: boolean
    winCondition: WinConditions
    mapInfo: MapInfo
    availableOperators: OperatorInfo[]
}
