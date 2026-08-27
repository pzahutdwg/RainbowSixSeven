import Config from "./config.js"

export default class Wall {
    x1: number
    y1: number
    x2: number
    y2: number
    destructible: boolean
    color: string = ''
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

    toSegment() {
        return { x1: this.x1 * Config.gridCellSize, y1: this.y1 * Config.gridCellSize, x2: (this.x2 + 1) * Config.gridCellSize, y2: (this.y2 + 1) * Config.gridCellSize }
    }

    // Returns the rectangle bounds of the wall (axis-aligned, includes wall thickness)
    toRectangle() {
        const xMin = this.x1 * Config.gridCellSize;
        const xMax = (this.x2 + 1) * Config.gridCellSize;
        const yMin = this.y1 * Config.gridCellSize;
        const yMax = (this.y2 + 1) * Config.gridCellSize;
        return { xMin, yMin, xMax, yMax };
    }

    shotAt(x: number, y: number) {

    }
}