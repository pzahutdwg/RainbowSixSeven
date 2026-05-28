import Config from "./config.js"

export default class Wall {
    x1: number
    y1: number
    x2: number
    y2: number
    destructible: boolean
    material: string = ''

    constructor(x1: number, y1: number, x2: number, y2: number, destructible: boolean, material: string = '') {
        this.x1 = x1
        this.y1 = y1
        this.x2 = x2
        this.y2 = y2
        this.destructible = destructible
        this.material = material
    }

    toSegment() {
        return { x1: this.x1 * Config.gridCellSize, y1: this.y1 * Config.gridCellSize, x2: this.x2 * Config.gridCellSize, y2: this.y2 * Config.gridCellSize }
    }

    // Returns the rectangle bounds of the wall (axis-aligned, includes wall thickness)
    toRectangle() {
        const xMin = Math.min(this.x1, this.x2) * Config.gridCellSize;
        let xMax = Math.max(this.x1, this.x2) * Config.gridCellSize;
        const yMin = Math.min(this.y1, this.y2) * Config.gridCellSize;
        let yMax = Math.max(this.y1, this.y2) * Config.gridCellSize;
        // Ensure rectangle has non-zero area (default to one grid cell thickness)
        if (xMax === xMin) xMax = xMin + Config.gridCellSize;
        if (yMax === yMin) yMax = yMin + Config.gridCellSize;
        return { xMin, yMin, xMax, yMax };
    }

    shotAt(x: number, y: number) {

    }
}