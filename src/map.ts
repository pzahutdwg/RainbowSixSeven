import Story from "../shared/story.js"
import Bomb from "./bomb.js"
import Wall from "./wall.js"

export default class Map {
    name: string
    stories: Story[]
    siteGroups: any[] = []

    constructor(name: string, stories: Story[], siteGroups: any[]) {
        this.name = name
        this.stories = stories
        this.siteGroups = siteGroups
    }
}

export interface SpawnArea {
    centerX: number
    centerY: number
    radius: number
    team: string
}

export interface DefuseArea {
    centerX: number
    centerY: number
    radius: number
    for: string
}