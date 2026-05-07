import { ctx, players } from './main.js'

export default class Player {
    x: number
    y: number
    team: string = ''
    id: number

    constructor(id: number) {
        this.id = id
        this.x = 0
        this.y = 0
        players.push(this)
    }

    draw() {
        ctx.fillStyle = this.team == 'team1' ? 'blue' : 'red'
        ctx.fillRect(this.x, this.y, 100, 100)
    }
}