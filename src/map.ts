import { MapInfo } from "../shared/info.js"
import Story from "./story.js"

export default class Map {
    name: string
    stories: Story[]
    mapInfo: MapInfo

    constructor(name: string, stories: Story[], mapInfo: MapInfo) {
        this.name = name
        this.stories = stories
        this.mapInfo = mapInfo
    }
}

export interface SpawnArea {
    centerX: number
    centerY: number
    radius: number
    team: string
    siteGroup: string
}

export interface DefuseArea {
    x1: number
    x2: number
    y1: number
    y2: number
    for: string
}