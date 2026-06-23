import Bomb from "./bomb.js"
import Wall from "./wall.js"

export default class Map {
    name: string
    walls: Wall[]
    /*
    Future floor area object:
    {
        material: string
        x1: num
        y1: num
        x2: num
        y2: num
        destructible: bool
    }
    */
    floorAreas: any[]
    bombs: Bomb[]

    constructor(name: string, walls: Wall[], floorAreas: any[], bombs: Bomb[]) {
        this.name = name
        this.walls = walls
        this.floorAreas = floorAreas
        this.bombs = bombs
    }
}