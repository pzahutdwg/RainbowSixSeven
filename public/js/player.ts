import Camera from './camera.js'
import Gun from './gun.js'
import { canvas, ctx, players } from './main.js'

export default class Player {
    x: number
    y: number
    team: string = ''
    health: number | null = null
    maxHealth: number | null = null
    primary: Gun | null = null
    secondary: Gun | null = null
    selectedWeapon: Gun | null = null
    id: number

    constructor(id: number) {
        this.id = id
        this.x = 0
        this.y = 0
        players.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x - canvas.width / 2
            offY = camera.y - canvas.height / 2
        }

        ctx.fillStyle = this.team == 'team1' ? 'blue' : 'red'
        ctx.beginPath()
        ctx.arc(this.x - offX, this.y - offY, 50, 0, Math.PI * 2)
        ctx.fill()
    }
}