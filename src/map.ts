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
    centerX: number
    centerY: number
    radius: number
    for: string
}

export interface MapInfo {
    attackerSpawns: string[]
    siteGroups: string[]
    name: string
}