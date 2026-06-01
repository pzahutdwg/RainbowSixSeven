import Camera from "./camera.js"
import Mouse from "./mouse.js"
import Wall from "./wall.js"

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

const mouse = new Mouse(document)

const placeType = document.getElementById('placeType') as HTMLSelectElement
const destructibleWalls = document.getElementById('destructibleWalls') as HTMLInputElement

let dragging = false
let dragStartX: number | null = null
let dragStartY: number | null = null
let dragEndX: number | null = null
let dragEndY: number | null = null

let walls: Wall[] = []

function getCanvasMousePosition() {
    const rect = canvas.getBoundingClientRect()

    return {
        x: mouse.x - rect.left,
        y: mouse.y - rect.top,
    }
}

function snapToCell(value: number, gridSize: number) {
    // return snapped pixel coordinate in world space
    return Math.floor(value / gridSize) * gridSize
}

function main() {
    ctx.fillStyle = 'grey'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const gridSize = 50
    const { x: canvasMouseX, y: canvasMouseY } = getCanvasMousePosition()
    const worldMouseX = canvasMouseX + MainCamera.x
    const worldMouseY = canvasMouseY + MainCamera.y
    const snappedMouseX = snapToCell(worldMouseX, gridSize)
    const snappedMouseY = snapToCell(worldMouseY, gridSize)

    ctx.strokeStyle = "black";
    ctx.lineWidth = 1;

    const offsetX = ((MainCamera.x % gridSize) + gridSize) % gridSize;
    const offsetY = ((MainCamera.y % gridSize) + gridSize) % gridSize;

    // compute hovered cell in world grid coordinates
    const hoveredCellX = snappedMouseX / gridSize
    const hoveredCellY = snappedMouseY / gridSize

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.fillRect(hoveredCellX * gridSize - MainCamera.x, hoveredCellY * gridSize - MainCamera.y, gridSize, gridSize)

    // Black grid lines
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

    if (mouse.left && !dragging && placeType.value != 'bomb') {
        dragging = true
        // store start in world coordinates on the grid
        dragStartX = hoveredCellX
        dragStartY = hoveredCellY
        dragEndX = null
        dragEndY = null
    }

    if (dragging && !mouse.left && placeType.value != 'bomb' && Number.isFinite(dragStartX) && Number.isFinite(dragStartY)) {
        dragging = false
        dragEndX = hoveredCellX
        dragEndY = hoveredCellY

        // walls stored in world coordinates
        walls.push(new Wall(
            dragStartX!,
            dragStartY!,
            dragEndX!,
            dragEndY!,
            destructibleWalls.checked,
        ))
    }

    // Draw
    for (let wall of walls) {
        wall.draw(MainCamera)
    }

    requestAnimationFrame(main)
}

requestAnimationFrame(main)