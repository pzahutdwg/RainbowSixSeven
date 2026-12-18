import type { GadgetInfo, UtilityInfo } from '../../shared/info.js'
import Camera from './camera.js'
import Gun from './gun.js'
import { canvas, ctx, gameState, players } from './main.js'

export default class Player {
    hasDefuser: boolean = false
    canDefuse: boolean = false
    x: number = 0
    y: number = 0
    z: number = 0
    team: string = ''
    health: number | undefined = undefined
    maxHealth: number | undefined = undefined
    dead: boolean = false
    primary: Gun | null = null
    secondary: Gun | null = null
    utilGun: Gun | null = null
    gadget: GadgetInfo | undefined
    utility: UtilityInfo | undefined
    utilCount: number = 0
    gadgetCount: number = 0
    selectedWeapon: Gun | null = null
    id: number
    username: string = ''
    kills: number = 0
    deaths: number = 0
    flashBanged: number = 0
    activeCam: number | null = null
    viewingX: number | null = null
    viewingY: number | null = null
    viewingZ: number | null = null

    constructor(id: number) {
        this.id = id

        players.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x
            offY = camera.y
        }

        if (gameState?.teamsSwitched) {
            ctx.fillStyle = this.team == 'team1' ? 'red' : 'blue'
        } else {
            ctx.fillStyle = this.team == 'team1' ? 'blue' : 'red'
        }

        if (this.dead) ctx.fillStyle = 'rgb(73, 73, 73)'
        ctx.beginPath()
        ctx.arc(this.x - offX, this.y - offY, 50, 0, Math.PI * 2)
        ctx.fill()
    }
}