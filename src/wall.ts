import Config from "./config.js"

interface Segment {
    x1: number
    y1: number
    x2: number
    y2: number
}

function entryTime(segment: Segment, rectangle: { xMin: number, yMin: number, xMax: number, yMax: number }): number | null {
    const dx = segment.x2 - segment.x1
    const dy = segment.y2 - segment.y1
    let entry = 0
    let exit = 1

    const boundaries: Array<[number, number]> = [
        [-dx, segment.x1 - rectangle.xMin],
        [dx, rectangle.xMax - segment.x1],
        [-dy, segment.y1 - rectangle.yMin],
        [dy, rectangle.yMax - segment.y1]
    ]

    for (const [p, q] of boundaries) {
        if (p === 0) {
            if (q < 0) return null
            continue
        }

        const ratio = q / p
        if (p < 0) entry = Math.max(entry, ratio)
        else exit = Math.min(exit, ratio)

        if (entry > exit) return null
    }

    return entry
}

export default class Wall {
    x1: number
    y1: number
    x2: number
    y2: number
    destructible: boolean
    color: string = ''
    seeThrough: boolean

    hits: any[]

    constructor(x1: number, y1: number, x2: number, y2: number, destructible: boolean, seeThrough: boolean, color: string = '') {
        this.x1 = Math.min(x1, x2)
        this.y1 = Math.min(y1, y2)
        this.x2 = Math.max(x1, x2)
        this.y2 = Math.max(y1, y2)
        this.destructible = destructible
        this.color = color
        this.seeThrough = seeThrough

        this.hits = []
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

    entryTime(segment: Segment): number | null {
        return entryTime(segment, this.toRectangle())
    }

    private findCell(segment: Segment): { x: number, y: number } | null {
        let cellX: number | undefined
        let cellY: number | undefined
        let closestEntry = Infinity

        for (let candidateX = this.x1; candidateX <= this.x2; candidateX++) {
            for (let candidateY = this.y1; candidateY <= this.y2; candidateY++) {
                const candidateEntry = entryTime(segment, {
                    xMin: candidateX * Config.gridCellSize,
                    yMin: candidateY * Config.gridCellSize,
                    xMax: (candidateX + 1) * Config.gridCellSize,
                    yMax: (candidateY + 1) * Config.gridCellSize
                })

                if (candidateEntry !== null && candidateEntry < closestEntry) {
                    closestEntry = candidateEntry
                    cellX = candidateX
                    cellY = candidateY
                }
            }
        }

        return cellX === undefined || cellY === undefined ? null : { x: cellX, y: cellY }
    }

    private splitCell(cellX: number, cellY: number): Wall[] {
        const walls: Wall[] = []
        const addWall = (x1: number, y1: number, x2: number, y2: number) => {
            if (x1 <= x2 && y1 <= y2) {
                walls.push(new Wall(
                    x1, y1, x2, y2,
                    this.destructible, this.seeThrough, this.color
                ))
            }
        }

        addWall(this.x1, this.y1, cellX - 1, this.y2)
        addWall(cellX + 1, this.y1, this.x2, this.y2)
        addWall(cellX, this.y1, cellX, cellY - 1)
        addWall(cellX, cellY + 1, cellX, this.y2)

        for (const hit of this.hits) {
            const wall = walls.find(candidate =>
                hit.x >= candidate.x1 && hit.x <= candidate.x2 &&
                hit.y >= candidate.y1 && hit.y <= candidate.y2
            )
            if (wall) wall.hits.push(hit)
        }

        return walls
    }

    breakAt(segment: Segment): Wall[] | null {
        const cell = this.findCell(segment)
        return cell ? this.breakCell(cell.x, cell.y) : null
    }

    breakCell(cellX: number, cellY: number): Wall[] {
        if (cellX < this.x1 || cellX > this.x2 || cellY < this.y1 || cellY > this.y2) {
            return [this]
        }

        return this.splitCell(cellX, cellY)
    }

    shotAt(segment: Segment): Wall[] {
        const cell = this.findCell(segment)
        if (!cell) {
            return [this]
        }

        this.hits.push(cell)


        const hitsInCell = this.hits.filter(hit =>
            hit.x === cell.x &&
            hit.y === cell.y
        ).length

        if (hitsInCell < 15) return [this]

        return this.splitCell(cell.x, cell.y)
    }
}