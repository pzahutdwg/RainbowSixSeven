export default class Bomb {
    x: number
    y: number
    name: string

    bombDefuseTime: number = 7.5 * 1000 //!

    defusing: boolean = false
    defuseTimeout: NodeJS.Timeout | null = null

    constructor(x: number, y: number, name: string) {
        this.x = x
        this.y = y
        this.name = name
    }

    beginDefuse() {
        if (this.defusing) return //! Change this to also have an area check

        this.defusing = true
        this.defuseTimeout = setTimeout(() => {
            this.defusing = false
            //! Win the game ig
        }, this.bombDefuseTime)
    }

    quitDefuse() {
        if (!this.defusing || !this.defuseTimeout) return

        clearTimeout(this.defuseTimeout)
        this.defusing = false
    }
}