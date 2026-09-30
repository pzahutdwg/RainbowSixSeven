import Camera from "./camera.js"
const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D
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

        let drawX = (this.x1 * 50 - offX) * scale
        let drawY = (this.y1 * 50 - offY) * scale
        let pxWidth = ((((this.x2 - this.x1) + 1) * 50) + 1) * scale
        let pxHeight = ((((this.y2 - this.y1) + 1) * 50) + 1) * scale

        if (
            drawX + pxWidth <= 0 ||
            drawX >= canvas.width ||
            drawY + pxHeight <= 0 ||
            drawY >= canvas.height
        ) return

        ctx.fillStyle = this.color ? this.color : '#8B7355'
        ctx.strokeStyle = this.color ? this.color : '#8B7355'

        if (outlineMode && outlineMode.checked) {
            ctx.globalAlpha = .75
            ctx.fillRect(drawX, drawY, pxWidth, pxHeight)

            ctx.globalAlpha = 1
            ctx.strokeRect(drawX, drawY, pxWidth, pxHeight)

            // Draw a small red box in the center of the floor area
            ctx.fillStyle = 'red'
            const centerX = ((this.x1 + this.x2 + 1) * 25 - offX) * scale
            const centerY = ((this.y1 + this.y2 + 1) * 25 - offY) * scale
            const boxSize = 10 * scale
            ctx.fillRect(centerX - boxSize / 2, centerY - boxSize / 2, boxSize, boxSize)

        } else {
            ctx.fillRect(drawX, drawY, pxWidth, pxHeight)
        }
    }
}
