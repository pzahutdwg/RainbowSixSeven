import Camera from "./camera.js"
import { ctx, floorAreas } from "./main.js"
const outlineMode = document.getElementById('outlineMode') as HTMLInputElement | null

export default class FloorArea {
    x1: number
    y1: number
    x2: number
    y2: number
    color: string

    constructor(x1: number, y1: number, x2: number, y2: number, color: string = '') {
        this.x1 = Math.min(x1, x2)
        this.y1 = Math.min(y1, y2)
        this.x2 = Math.max(x1, x2)
        this.y2 = Math.max(y1, y2)
        this.color = color
        floorAreas.push(this)
    }

    draw(camera: Camera | null = null) {
        let offX = 0
        let offY = 0
        let scale = 1

        if (camera) {
            offX = camera.x
            offY = camera.y
            scale = camera.scale
        }

        ctx.fillStyle = this.color ? this.color : '#8B7355'
        ctx.strokeStyle = this.color ? this.color : '#8B7355'

        if (outlineMode && outlineMode.checked) {
            ctx.globalAlpha = .75
            ctx.fillRect(
                (this.x1 * 50 - offX) * scale,
                (this.y1 * 50 - offY) * scale,
                ((((this.x2 - this.x1) + 1) * 50) + 1) * scale,
                ((((this.y2 - this.y1) + 1) * 50) + 1) * scale
            )
            ctx.globalAlpha = 1
            ctx.strokeRect(
                (this.x1 * 50 - offX) * scale,
                (this.y1 * 50 - offY) * scale,
                ((((this.x2 - this.x1) + 1) * 50) + 1) * scale,
                ((((this.y2 - this.y1) + 1) * 50) + 1) * scale
            )

            // Draw a small red box in the center of the floor area
            ctx.fillStyle = 'red'
            const centerX = ((this.x1 + this.x2 + 1) * 25 - offX) * scale
            const centerY = ((this.y1 + this.y2 + 1) * 25 - offY) * scale
            const boxSize = 10 * scale
            ctx.fillRect(centerX - boxSize / 2, centerY - boxSize / 2, boxSize, boxSize)

        } else {
            ctx.fillRect(
                (this.x1 * 50 - offX) * scale,
                (this.y1 * 50 - offY) * scale,
                ((((this.x2 - this.x1) + 1) * 50) + 1) * scale,
                ((((this.y2 - this.y1) + 1) * 50) + 1) * scale
            )
        }
    }
}
