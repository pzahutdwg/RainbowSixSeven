import Camera from "./camera.js"
const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D

export default class Bomb {
    x: number
    y: number
    name: string
    siteGroup: string

    constructor(x: number, y: number, name: string, siteGroup: string) {
        this.x = x
        this.y = y
        this.name = name
        this.siteGroup = siteGroup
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

        ctx.fillStyle = 'rgb(250, 195, 65)'
        ctx.fillRect((this.x * 50 - offX) * scale, (this.y * 50 - offY) * scale, 100 * scale, 100 * scale)

        ctx.fillStyle = 'black'
        ctx.font = `bold ${20 * scale}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(this.name, (this.x * 50 - offX + 50) * scale, (this.y * 50 - offY + 50) * scale)
        ctx.fillText(`(${this.siteGroup})`, (this.x * 50 - offX + 50) * scale, (this.y * 50 - offY + 70) * scale)

    }
}