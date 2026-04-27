import { ctx } from './main.js'

export default class Player {
    x: number
    y: number
    id: number

    constructor(id: number) {
        this.id = id
        this.x = 0
        this.y = 0
    }

    draw() {
        ctx.fillStyle = 'blue'
        ctx.fillRect(this.x, this.y, 100, 100)
    }
}