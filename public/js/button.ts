import { mouse } from "./main.js"

const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D

export function defaultDraw(button: Button) {
    ctx.fillStyle = button.backgroundColor
    ctx.fillRect(button.x, button.y, button.width, button.height)

    ctx.fillStyle = button.textColor
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText(button.text, button.x + button.width / 2, button.y + button.height / 2)
}

export default class Button {
    x: number
    y: number
    width: number
    height: number

    text: string
    textColor: string
    backgroundColor: string

    mouseHovering: boolean = false

    onClick: any
    draw: any
    hoverDraw: any

    constructor(
        x: number, y: number, width: number, height: number,
        text: string, textColor: string,
        backgroundColor: string,
        onClick: any,
        draw: any,
        hoverDraw: any
    ) {
        this.x = x
        this.y = y
        this.width = width
        this.height = height
        this.text = text
        this.textColor = textColor
        this.backgroundColor = backgroundColor

        this.onClick = onClick
        this.draw = draw
        this.hoverDraw = hoverDraw
    }

    update() {
        if (mouse.x >= this.x && mouse.x <= this.x + this.width && mouse.y >= this.y && mouse.y <= this.y + this.height) this.mouseHovering = true
        else this.mouseHovering = false

        if (this.mouseHovering && mouse.left) this.onClick()

        if (this.mouseHovering) this.hoverDraw(); else this.draw()
    }
}