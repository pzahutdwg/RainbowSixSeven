import Camera from "./camera.js"
import { canvas, ctx, walls } from "./main.js"

export default class Wall {
    x1: number
    y1: number
    x2: number
    y2: number
    destructible: boolean

    constructor(x1: number, y1: number, x2: number, y2: number, destructible: boolean) {
        this.x1 = x1
        this.y1 = y1
        this.x2 = x2
        this.y2 = y2
        this.destructible = destructible
        walls.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x - canvas.width / 2
            offY = camera.y - canvas.height / 2
        }

        ctx.fillStyle = '#462d11'
        ctx.fillRect(
            this.x1 * 50 - offX,
            this.y1 * 50 - offY,
            Math.abs(this.x2 - this.x1) * 50 || 50,
            Math.abs(this.y2 - this.y1) * 50 || 50
        )
    }
}