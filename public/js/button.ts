import { mouse } from "./main.js"
import { ctx } from "./main.js"

export function defaultDraw(button: Button) {
    ctx.fillStyle = button.backgroundColor
    ctx.fillRect(button.x, button.y, button.width, button.height)

    ctx.fillStyle = button.textColor
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText(button.text, button.x + button.width / 2, button.y + button.height / 2)
}

type Pointer = () => {}

export default class Button {
    x: number
    y: number
    width: number
    height: number

    text: string
    textColor: string
    backgroundColor: string

    mouseHovering: boolean = false

    onClick: Pointer
    draw: Pointer
    hoverDraw: Pointer

    constructor(
        x: number, y: number, width: number, height: number,
        text: string, textColor: string,
        backgroundColor: string,
        onClick: Pointer,
        draw: Pointer,
        hoverDraw: Pointer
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
        if (mouse.x >= this.x && mouse.x <= this.width && mouse.y >= this.y && mouse.y <= this.height) this.mouseHovering = true
        if (this.mouseHovering && mouse.click) this.onClick()

        if (this.mouseHovering) this.hoverDraw(); else this.draw()
    }
}