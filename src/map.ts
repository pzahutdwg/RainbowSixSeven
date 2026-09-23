import Story from "./story.js"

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