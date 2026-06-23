import Camera from "./camera.js"
import { bombs, ctx } from "./main.js"

export default class Bomb {
    x: number
    y: number

    constructor(x: number, y: number) {
        this.x = x
        this.y = y
        bombs.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x
            offY = camera.y
        }

        ctx.fillStyle = 'rgb(250, 195, 65)'
        ctx.fillRect(this.x * 50 - offX, this.y * 50 - offY, 100, 100)
    }
}