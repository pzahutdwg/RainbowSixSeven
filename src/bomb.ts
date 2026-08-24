export default class Bomb {
    x: number
    y: number
    name: string
    siteGroup: string

    constructor(x: number, y: number, name: string, siteGroup: string) {
        this.x = x
        this.y = y
        this.name = name
        this.siteGroup = siteGroup
    }
}