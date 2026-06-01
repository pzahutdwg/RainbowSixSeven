export default class Camera {
    x: number
    y: number
    focus: any
    draggable: boolean = false

    rightMouseDown: boolean = false
    mouseX: number = 0
    mouseY: number = 0

    constructor(x: number, y: number, draggable: boolean = false) {
        this.x = x
        this.y = y
        this.draggable = draggable
    }

    update(canvas: HTMLCanvasElement | null = null) {
        if (this.focus) {
            if (!Number.isFinite(this.focus.x) || !Number.isFinite(this.focus.y)) throw new Error('Camera focus must have valid X and Y values.')

            this.x = this.focus.x
            this.y = this.focus.y
        }

        if (canvas) {
            this.x -= canvas.width / 2
            this.y -= canvas.height / 2
        }
    }

    setUpDragListeners(document: HTMLDocument) {
        document.addEventListener('mousemove', (e) => {
            const previousMouseX = this.mouseX
            const previousMouseY = this.mouseY

            // If right mouse is down and dragging is enabled, move the camera by the mouse delta
            if (this.draggable && this.rightMouseDown) {
                const dx = e.movementX ?? (e.clientX - previousMouseX)
                const dy = e.movementY ?? (e.clientY - previousMouseY)

                // Inverse movement so dragging the view moves the camera oppositely
                this.x -= dx
                this.y -= dy
            }

            this.mouseX = e.clientX
            this.mouseY = e.clientY
        })

        document.addEventListener('mousedown', (e) => {
            if (e.button !== 2) return

            this.mouseX = e.clientX
            this.mouseY = e.clientY
            this.rightMouseDown = true
        })

        document.addEventListener('contextmenu', (e) => {
            e.preventDefault()
        })

        document.addEventListener('mouseup', (e) => {
            this.mouseX = e.clientX
            this.mouseY = e.clientY
            if (e.button == 2) this.rightMouseDown = false
        })
    }
}