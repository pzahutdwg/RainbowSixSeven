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
}