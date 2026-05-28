import Camera from "./camera.js"

const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D

function resizeCanvas() {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight - 150
}

resizeCanvas()
window.addEventListener('resize', resizeCanvas)

const MainCamera = new Camera(0, 0, true)
MainCamera.setUpDragListeners(document)

const mouse = { x: 0, y: 0 }

canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect()
    mouse.x = event.clientX - rect.left
    mouse.y = event.clientY - rect.top
})

function main() {
    ctx.fillStyle = 'grey'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const gridSize = 50

    ctx.strokeStyle = "black";
    ctx.lineWidth = 1;

    const offsetX = ((MainCamera.x % gridSize) + gridSize) % gridSize;
    const offsetY = ((MainCamera.y % gridSize) + gridSize) % gridSize;

    const hoveredCellX = Math.floor((mouse.x + offsetX) / gridSize) * gridSize - offsetX
    const hoveredCellY = Math.floor((mouse.y + offsetY) / gridSize) * gridSize - offsetY

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.fillRect(hoveredCellX, hoveredCellY, gridSize, gridSize)

    for (let x = -offsetX; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = -offsetY; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }



    requestAnimationFrame(main)
}

requestAnimationFrame(main)