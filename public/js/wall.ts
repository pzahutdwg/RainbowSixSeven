import Camera from "./camera.js"
const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D

const outlineMode = document.getElementById('outlineMode') as HTMLInputElement | null
const blackWalls = document.getElementById('blackWalls') as HTMLInputElement | null
const colorCodeWalls = document.getElementById('colorCodeWalls') as HTMLSelectElement | null

export default class Wall {
    x1: number
    y1: number
    x2: number
    y2: number
    destructible: boolean
    color: string
    seeThrough: boolean

    constructor(x1: number, y1: number, x2: number, y2: number, destructible: boolean, seeThrough: boolean, color: string = '') {
        this.x1 = Math.min(x1, x2)
        this.y1 = Math.min(y1, y2)
        this.x2 = Math.max(x1, x2)
        this.y2 = Math.max(y1, y2)
        this.destructible = destructible
        this.color = color
        this.seeThrough = seeThrough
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

        ctx.fillStyle = blackWalls && blackWalls.checked ? 'black' : this.color || '#462d11'
        ctx.strokeStyle = blackWalls && blackWalls.checked ? 'black' : this.color || '#462d11'

        if (colorCodeWalls && colorCodeWalls.value == 'destructibility') {
            ctx.fillStyle = !this.destructible ? 'rgba(255, 0, 0, 0.5)' : 'rgba(0, 255, 0, .5)'
            ctx.strokeStyle = !this.destructible ? 'rgb(255, 0, 0)' : 'rgb(0, 255, 0)'
        }

        if (colorCodeWalls && colorCodeWalls.value == 'seeThrough') {
            ctx.fillStyle = !this.seeThrough ? 'rgba(255, 0, 0, 0.5)' : 'rgba(0, 255, 0, .5)'
            ctx.strokeStyle = !this.seeThrough ? 'rgb(255, 0, 0)' : 'rgb(0, 255, 0)'
        }

        if (outlineMode && outlineMode.checked) {
            ctx.globalAlpha = .5
            ctx.fillRect(drawX, drawY, pxWidth, pxHeight)

            ctx.globalAlpha = 1
            ctx.strokeRect(drawX, drawY, pxWidth, pxHeight)

        } else {
            ctx.fillRect(drawX, drawY, pxWidth, pxHeight)
        }
    }
}