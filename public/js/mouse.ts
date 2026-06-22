export default class Mouse {
    x: number = 0
    y: number = 0
    left: boolean = false
    middle: boolean = false
    right: boolean = false
    click: boolean = false

    constructor(document: HTMLDocument) {
        document.addEventListener('contextmenu', (e) => e.preventDefault())

        document.addEventListener('mousemove', (e) => {
            this.x = e.clientX
            this.y = e.clientY
        })

        document.addEventListener('mousedown', (e) => {
            this.x = e.clientX
            this.y = e.clientY

            if (e.button === 0) this.left = true
            else if (e.button === 1) this.middle = true
            else if (e.button === 2) this.right = true
        })

        document.addEventListener('mouseup', (e) => {
            this.x = e.clientX
            this.y = e.clientY

            if (this.left) this.click = true
            if (e.button === 0) this.left = false
            else if (e.button === 1) this.middle = false
            else if (e.button === 2) this.right = false
        })
    }
}