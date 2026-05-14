import Camera from "./camera.js"
import { bullets, canvas, ctx } from "./main.js"

export default class Bullet {
    lastX: number
    lastY: number
    x: number
    y: number
    id: number

    constructor(
        lastX: number,
        lastY: number,
        x: number,
        y: number,
        id: number
    ) {
        this.lastX = lastX
        this.lastY = lastY
        this.x = x
        this.y = y
        this.id = id

        bullets.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x - canvas.width / 2
            offY = camera.y - canvas.height / 2
        }

        ctx.strokeStyle = '#ffd358'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(this.lastX - offX, this.lastY - offY)
        ctx.lineTo(this.x - offX, this.y - offY)
        ctx.stroke()
    }
}