import Map from "../../src/map.js"
import Bomb from "./bomb.js"
import Camera from "./camera.js"
import FloorArea from "./floorArea.js"
import Mouse from "./mouse.js"
import { socket } from "./requirements.js"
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
let bombs: Bomb[] = []
let floorAreas: FloorArea[] = []

type Constructor<T extends object> = {
    prototype: T
}

function hydrateEntity<T extends object>(constructor: Constructor<T>, data: Partial<T>): T {
    return Object.assign(Object.create(constructor.prototype), data)
}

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

/*
name: string
walls: Wall[]
floorAreas: any[]
bombs: Bomb[]
*/

const saveBtn = document.getElementById('save') as HTMLButtonElement
const saveName = document.getElementById('saveName') as HTMLInputElement

saveBtn.addEventListener('click', (e) => {
    socket.emit('saveMap', {
        name: saveName.value,
        walls: walls,
        floorAreas: floorAreas,
        bombs: bombs
    })
})

const loadBtn = document.getElementById('load') as HTMLButtonElement
const loadName = document.getElementById('loadName') as HTMLInputElement

loadBtn.addEventListener('click', (e) => {
    socket.emit('requestMap', loadName.value.trim())
})

socket.on('loadMap', (map: Map | null) => {
    if (!map) {
        alert(`Map "${loadName.value.trim()}" was not found.`)
        return
    }

    walls = (map.walls ?? []).map((wall) => hydrateEntity(Wall, wall))
    floorAreas = (map.floorAreas ?? []).map((floorArea) => hydrateEntity(FloorArea, floorArea))
    bombs = (map.bombs ?? []).map((bomb) => hydrateEntity(Bomb, bomb))

    if (map.name) {
        saveName.value = map.name
        loadName.value = map.name
    }
})

function main() {
    ctx.fillStyle = 'grey'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const gridSize = 50
    const { x: canvasMouseX, y: canvasMouseY } = getCanvasMousePosition()
    const worldMouseX = canvasMouseX + MainCamera.x
    const worldMouseY = canvasMouseY + MainCamera.y
    const snappedMouseX = snapToCell(worldMouseX, gridSize)
    const snappedMouseY = snapToCell(worldMouseY, gridSize)

    const offsetX = ((MainCamera.x % gridSize) + gridSize) % gridSize;
    const offsetY = ((MainCamera.y % gridSize) + gridSize) % gridSize;

    // compute hovered cell in world grid coordinates
    const hoveredCellX = snappedMouseX / gridSize
    const hoveredCellY = snappedMouseY / gridSize

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.fillRect(hoveredCellX * gridSize - MainCamera.x, hoveredCellY * gridSize - MainCamera.y, gridSize, gridSize)

    if (mouse.left && !dragging && placeType.value != 'bomb' &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height) {

        dragging = true
        // store start in world coordinates on the grid
        dragStartX = hoveredCellX
        dragStartY = hoveredCellY
        dragEndX = null
        dragEndY = null
    }

    if (dragging && !mouse.left && placeType.value != 'bomb' && Number.isFinite(dragStartX) && Number.isFinite(dragStartY) &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height) {

        dragging = false
        dragEndX = hoveredCellX
        dragEndY = hoveredCellY

        const minX = Math.min(dragStartX!, dragEndX!)
        const maxX = Math.max(dragStartX!, dragEndX!)
        const minY = Math.min(dragStartY!, dragEndY!)
        const maxY = Math.max(dragStartY!, dragEndY!)

        if (placeType.value === 'erase') {
            // Remove bombs that overlap with erased area
            bombs = bombs.filter(bomb => {
                // Bomb occupies cells (bomb.x, bomb.y) to (bomb.x + 1, bomb.y + 1)
                const bombMinX = bomb.x
                const bombMaxX = bomb.x + 1
                const bombMinY = bomb.y
                const bombMaxY = bomb.y + 1

                // Check if bomb overlaps with erased rectangle
                const overlaps = !(bombMaxX <= minX || bombMinX >= maxX + 1 || bombMaxY <= minY || bombMinY >= maxY + 1)
                return !overlaps // Keep bombs that don't overlap
            })

            // Remove floor areas that overlap with erased area
            floorAreas = floorAreas.filter(area => {
                const areaMinX = area.x1
                const areaMaxX = area.x2 + 1
                const areaMinY = area.y1
                const areaMaxY = area.y2 + 1

                // Check if floor area overlaps with erased rectangle
                const overlaps = !(areaMaxX <= minX || areaMinX >= maxX + 1 || areaMaxY <= minY || areaMinY >= maxY + 1)
                return !overlaps // Keep areas that don't overlap
            })

            // Remove walls that overlap with erased area
            walls = walls.filter(wall => {
                const overlaps = !(wall.x2 < minX || wall.x1 > maxX || wall.y2 < minY || wall.y1 > maxY)
                return !overlaps
            })
        } else if (placeType.value === 'wall') {
            // walls stored in world coordinates
            walls.push(new Wall(
                dragStartX!,
                dragStartY!,
                dragEndX!,
                dragEndY!,
                destructibleWalls.checked,
            ))
        } else if (placeType.value === 'floor area') {
            // floor areas stored in world coordinates
            floorAreas.push(new FloorArea(
                dragStartX!,
                dragStartY!,
                dragEndX!,
                dragEndY!,
            ))
        }
    }

    if (mouse.click && placeType.value == 'bomb' &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height) {
        bombs.push(new Bomb(hoveredCellX, hoveredCellY))
    }

    mouse.click = false

    // Draw
    for (let floorArea of floorAreas) {
        floorArea.draw(MainCamera)
    }

    for (let wall of walls) {
        wall.draw(MainCamera)
    }

    for (let bomb of bombs) {
        bomb.draw(MainCamera)
    }

    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = 1;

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

    // Draw a circle to represent the size of a player
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.beginPath()
    ctx.arc(canvasMouseX, canvasMouseY, 50, 0, Math.PI * 2)
    ctx.stroke()

    requestAnimationFrame(main)
}

requestAnimationFrame(main)