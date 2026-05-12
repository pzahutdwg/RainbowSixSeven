export default class Camera {
    x: number
    y: number
    focus: any

    constructor(x: number, y: number,) {
        this.x = x
        this.y = y
    }

    update() {
        if (this.focus) {
            if (!Number.isFinite(this.focus.x) || !Number.isFinite(this.focus.y)) throw new Error('Camera focus must have valid X and Y values.')

            this.x = this.focus.x
            this.y = this.focus.y
        }
    }
}