import Camera from './camera.js'
import Gun from './gun.js'
import { canvas, ctx, players } from './main.js'

export default class Player {
    hasDefuser: boolean = false
    x: number
    y: number
    team: string = ''
    health: number | undefined = undefined
    maxHealth: number | undefined = undefined
    dead: boolean
    primary: Gun | null = null
    secondary: Gun | null = null
    selectedWeapon: Gun | null = null
    id: number
    username: string = ''

    constructor(id: number) {
        this.id = id
        this.x = 0
        this.y = 0
        this.dead = false
        players.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x
            offY = camera.y
        }

        ctx.fillStyle = this.team == 'team1' ? 'blue' : 'red'
        if (this.dead) ctx.fillStyle = 'rgb(73, 73, 73)'
        ctx.beginPath()
        ctx.arc(this.x - offX, this.y - offY, 50, 0, Math.PI * 2)
        ctx.fill()
    }
}