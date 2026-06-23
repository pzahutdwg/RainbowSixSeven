import Camera from "./camera.js"
import { ctx, floorAreas } from "./main.js"

export default class FloorArea {
    x1: number
    y1: number
    x2: number
    y2: number

    constructor(x1: number, y1: number, x2: number, y2: number) {
        this.x1 = Math.min(x1, x2)
        this.y1 = Math.min(y1, y2)
        this.x2 = Math.max(x1, x2)
        this.y2 = Math.max(y1, y2)
        floorAreas.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0

        if (camera) {
            offX = camera.x
            offY = camera.y
        }

        ctx.fillStyle = '#8B7355'
        ctx.fillRect(
            this.x1 * 50 - offX,
            this.y1 * 50 - offY,
            (((this.x2 - this.x1) + 1) * 50) + 1,
            (((this.y2 - this.y1) + 1) * 50) + 1
        )
    }
}
