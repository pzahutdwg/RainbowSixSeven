import Map, { DefuseArea } from "../../src/map.js"
import Bomb from "./bomb.js"
import Camera from "./camera.js"
import FloorArea from "./floorArea.js"
import Mouse from "./mouse.js"
import { socket } from "./requirements.js"
import Wall from "./wall.js"
import { SpawnArea } from "../../src/map.js"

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

const arrowKeys: Record<string, boolean> = {}

function isTypingTarget(target: EventTarget | null) {
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || (target instanceof HTMLElement && target.isContentEditable)
}

const MIN_ZOOM = 0.1
const MAX_ZOOM = 4

document.addEventListener('wheel', (e) => {
    e.preventDefault()

    const { x: canvasMouseX, y: canvasMouseY } = getCanvasMousePosition()
    const currentScale = MainCamera.scale
    const nextScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, currentScale * Math.exp(-e.deltaY * 0.001)))

    if (nextScale === currentScale) return

    MainCamera.zoomTo(nextScale, canvasMouseX, canvasMouseY)
}, { passive: false })

const mouse = new Mouse(document)

const placeType = document.getElementById('placeType') as HTMLSelectElement
const destructibleWalls = document.getElementById('destructibleWalls') as HTMLInputElement

let dragging = false
let dragStartX: number | null = null
let dragStartY: number | null = null
let dragEndX: number | null = null
let dragEndY: number | null = null
let spawnAreaRadius: number = 10
let spawnAreaDragStartRadius: number = spawnAreaRadius

let walls: Wall[] = []
let bombs: Bomb[] = []
let floorAreas: FloorArea[] = []
let spawnAreas: SpawnArea[] = []
let defuseAreas: DefuseArea[] = []
let siteGroups = []

const spawnAreaTeam = document.getElementById('spawnAreaTeam') as HTMLInputElement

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


window.addEventListener('beforeunload', (event) => {
    // Standardizing the warning message
    event.preventDefault();
    event.returnValue = '';
});

const saveBtn = document.getElementById('save') as HTMLButtonElement
const saveName = document.getElementById('saveName') as HTMLInputElement
const placeColor = document.getElementById('placeColor') as HTMLInputElement

saveBtn.addEventListener('click', (e) => {
    socket.emit('saveMap', {
        name: saveName.value,
        walls: walls,
        floorAreas: floorAreas,
        bombs: bombs,
        spawnAreas: spawnAreas,
        defuseAreas: defuseAreas
    },
        (response: { ok: boolean; error?: string }) => {
            if (!response?.ok) {
                alert(`Failed to save map: ${response?.error ?? 'unknown error'}`)
                return
            }

            console.log('Map saved')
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

    walls = (map.walls ?? []).map((wall) => hydrateEntity(Wall, {
        ...wall,
        seeThrough: wall.seeThrough ?? false,
    }))
    floorAreas = (map.floorAreas ?? []).map((floorArea) => hydrateEntity(FloorArea, floorArea))
    bombs = (map.bombs ?? []).map((bomb) => hydrateEntity(Bomb, bomb))
    spawnAreas = (map.spawnAreas ?? []) as SpawnArea[]
    defuseAreas = (map.defuseAreas ?? []) as DefuseArea[]

    if (map.name) {
        saveName.value = map.name
        loadName.value = map.name
    }
})

const gridColor = document.getElementById('gridColor') as HTMLInputElement
gridColor.value = 'grey'

export let outlineMode = document.getElementById('outlineMode') as HTMLInputElement

const siteName = document.getElementById('siteName') as HTMLInputElement
const siteGroupName = document.getElementById('sites') as HTMLInputElement
const showOnly = document.getElementById('showOnly') as HTMLInputElement
const seeThroughWalls = document.getElementById('seeThroughWalls') as HTMLInputElement

function show(type: string) {
    return showOnly.value == type || showOnly.value == 'all' ||
        (showOnly.value == 'nonBomb' && ['wall', 'floorArea', 'spawnArea'].some(v => v == type))
}

document.addEventListener('keydown', (e) => {
    let key = e.key
    switch (key) {
        case 'e':
            placeType.value = 'erase'
            break
        case 'w':
            placeType.value = 'wall'
            break
        case 'd':
            placeType.value = 'defuseArea'
            break
        case 'b':
            placeType.value = 'bomb'
            break
        case 's':
            placeType.value = 'spawnArea'
            break
        case 'f':
            placeType.value = 'floor area'
            break
    }
})

function main() {
    /*
    :::    ::: :::::::::  :::::::::      ::: ::::::::::: ::::::::::
    :+:    :+: :+:    :+: :+:    :+:   :+: :+:   :+:     :+:
    +:+    +:+ +:+    +:+ +:+    +:+  +:+   +:+  +:+     +:+
    +#+    +:+ +#++:++#+  +#+    +:+ +#++:++#++: +#+     +#++:++#
    +#+    +#+ +#+        +#+    +#+ +#+     +#+ +#+     +#+
    #+#    #+# #+#        #+#    #+# #+#     #+# #+#     #+#
     ########  ###        #########  ###     ### ###     ##########
    */
    const arrowPanSpeed = 12 / MainCamera.scale

    // if (arrowKeys.ArrowLeft) MainCamera.x -= arrowPanSpeed
    // if (arrowKeys.ArrowRight) MainCamera.x += arrowPanSpeed
    // if (arrowKeys.ArrowUp) MainCamera.y -= arrowPanSpeed
    // if (arrowKeys.ArrowDown) MainCamera.y += arrowPanSpeed

    ctx.fillStyle = gridColor.value
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const gridSize = 50
    const { x: canvasMouseX, y: canvasMouseY } = getCanvasMousePosition()
    const worldMouseX = MainCamera.x + (canvasMouseX / MainCamera.scale)
    const worldMouseY = MainCamera.y + (canvasMouseY / MainCamera.scale)
    const snappedMouseX = snapToCell(worldMouseX, gridSize)
    const snappedMouseY = snapToCell(worldMouseY, gridSize)

    const offsetX = (((MainCamera.x % gridSize) + gridSize) % gridSize) * MainCamera.scale
    const offsetY = (((MainCamera.y % gridSize) + gridSize) % gridSize) * MainCamera.scale
    const scaledGridSize = gridSize * MainCamera.scale

    // compute hovered cell in world grid coordinates
    const hoveredCellX = snappedMouseX / gridSize
    const hoveredCellY = snappedMouseY / gridSize

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.fillRect((hoveredCellX * gridSize - MainCamera.x) * MainCamera.scale, (hoveredCellY * gridSize - MainCamera.y) * MainCamera.scale, scaledGridSize, scaledGridSize)

    if (
        mouse.middle && !dragging &&
        (placeType.value == 'spawnArea' || placeType.value == 'defuseArea') &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height
    ) {
        dragging = true
        dragStartX = worldMouseX
        dragStartY = worldMouseY
        spawnAreaDragStartRadius = spawnAreaRadius
    }

    if (
        dragging && mouse.middle &&
        (placeType.value == 'spawnArea' || placeType.value == 'defuseArea') &&
        Number.isFinite(dragStartX) && Number.isFinite(dragStartY) &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height
    ) {
        spawnAreaRadius = Math.max(
            10,
            spawnAreaDragStartRadius + (worldMouseX - dragStartX!)
        )
    }

    if (
        dragging && !mouse.middle &&
        (placeType.value == 'spawnArea' || placeType.value == 'defuseArea') &&
        Number.isFinite(dragStartX) && Number.isFinite(dragStartY) &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height
    ) {
        dragging = false
        spawnAreaRadius = Math.max(
            10,
            spawnAreaDragStartRadius + (worldMouseX - dragStartX!)
        )
    }

    if (
        mouse.left && !dragging &&
        placeType.value != 'bomb' && placeType.value != 'spawnArea' && placeType.value != 'defuseArea' &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height
    ) {

        dragging = true
        // store start in world coordinates on the grid
        dragStartX = hoveredCellX
        dragStartY = hoveredCellY
        dragEndX = null
        dragEndY = null
    }

    if (
        dragging && !mouse.left &&
        placeType.value != 'bomb' && placeType.value != 'spawnArea' && placeType.value != 'defuseArea' &&
        Number.isFinite(dragStartX) && Number.isFinite(dragStartY) &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height
    ) {

        dragging = false
        dragEndX = hoveredCellX
        dragEndY = hoveredCellY

        const minX = Math.min(dragStartX!, dragEndX!)
        const maxX = Math.max(dragStartX!, dragEndX!)
        const minY = Math.min(dragStartY!, dragEndY!)
        const maxY = Math.max(dragStartY!, dragEndY!)

        if (placeType.value === 'erase') {
            // Remove bombs that overlap with erased area
            if (show('bomb')) bombs = bombs.filter(bomb => {
                // Bomb occupies cells (bomb.x, bomb.y) to (bomb.x + 1, bomb.y + 1)
                const bombMinX = bomb.x
                const bombMaxX = bomb.x + 1
                const bombMinY = bomb.y
                const bombMaxY = bomb.y + 1

                // Check if bomb overlaps with erased rectangle
                const overlaps = !(bombMaxX <= minX || bombMinX >= maxX + 1 || bombMaxY <= minY || bombMinY >= maxY + 1)
                return !overlaps // Keep bombs that don't overlap
            })

            // Remove walls that overlap with erased area
            if (show('wall')) walls = walls.filter(wall => {
                const overlaps = !(wall.x2 < minX || wall.x1 > maxX || wall.y2 < minY || wall.y1 > maxY)
                return !overlaps
            })

            // Remove floor areas that overlap with erased area
            if (show('floorArea')) floorAreas = floorAreas.filter(area => {
                const areaMinX = area.x1
                const areaMaxX = area.x2 + 1
                const areaMinY = area.y1
                const areaMaxY = area.y2 + 1

                // Check if floor area overlaps with erased rectangle
                const overlaps = !(areaMaxX <= minX || areaMinX >= maxX + 1 || areaMaxY <= minY || areaMinY >= maxY + 1)
                return !overlaps // Keep areas that don't overlap
            })

            if (show('spawnArea')) spawnAreas = spawnAreas.filter(area => {
                const distance = Math.sqrt((area.centerX - worldMouseX) ** 2 + (area.centerY - worldMouseY) ** 2)
                const overlaps = distance <= area.radius
                return !overlaps
            })

            if (show('defuseArea')) defuseAreas = defuseAreas.filter(area => {
                const distance = Math.sqrt((area.centerX - worldMouseX) ** 2 + (area.centerY - worldMouseY) ** 2)
                const overlaps = distance <= area.radius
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
                seeThroughWalls.checked,
                placeColor.value
            ))
        } else if (placeType.value === 'floor area') {
            // floor areas stored in world coordinates
            floorAreas.push(new FloorArea(
                dragStartX!,
                dragStartY!,
                dragEndX!,
                dragEndY!,
                placeColor.value
            ))
        }
    }

    if (mouse.click &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height) {
        if (placeType.value == 'bomb') bombs.push(new Bomb(hoveredCellX, hoveredCellY, siteName.value, siteGroupName.value))
        if (placeType.value == 'spawnArea') {
            spawnAreas.push({
                centerX: worldMouseX,
                centerY: worldMouseY,
                radius: spawnAreaRadius,
                team: spawnAreaTeam.value.trim(),
            })
        }
        if (placeType.value == 'defuseArea') {
            defuseAreas.push({
                centerX: worldMouseX,
                centerY: worldMouseY,
                radius: spawnAreaRadius,
                for: siteName.value.trim()
            })
        }

    }

    mouse.click = false

    /*
    :::::::::  :::::::::      :::     :::       :::
    :+:    :+: :+:    :+:   :+: :+:   :+:       :+:
    +:+    +:+ +:+    +:+  +:+   +:+  +:+       +:+
    +#+    +:+ +#++:++#:  +#++:++#++: +#+  +:+  +#+
    +#+    +#+ +#+    +#+ +#+     +#+ +#+ +#+#+ +#+
    #+#    #+# #+#    #+# #+#     #+#  #+#+# #+#+#
    #########  ###    ### ###     ###   ###   ###
    */
    if (show('floorArea')) for (let floorArea of floorAreas) {
        floorArea.draw(MainCamera)
    }

    if (show('spawnArea')) for (let spawnArea of spawnAreas) {
        const spawnAreaX = (spawnArea.centerX - MainCamera.x) * MainCamera.scale
        const spawnAreaY = (spawnArea.centerY - MainCamera.y) * MainCamera.scale
        const spawnAreaRadius = spawnArea.radius * MainCamera.scale

        ctx.fillStyle = spawnArea.team == 'team1' ? 'rgba(0, 106, 255, 0.1)' : 'rgba(255, 0, 0, 0.1)'
        ctx.fillStyle = spawnArea.team != 'team2' ? 'rgba(16, 143, 22, 0.1)' : 'rgba(179, 35, 35, 0.1)'
        ctx.beginPath()
        ctx.arc(spawnAreaX, spawnAreaY, spawnAreaRadius, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = spawnArea.team == 'team1' ? 'rgba(14, 34, 146, 0.75)' : 'rgba(179, 35, 35, 0.75)'
        ctx.strokeStyle = spawnArea.team != 'team2' ? 'rgba(16, 143, 22, 0.75)' : 'rgba(179, 35, 35, 0.75)'
        ctx.beginPath()
        ctx.arc(spawnAreaX, spawnAreaY, spawnAreaRadius, 0, Math.PI * 2)
        ctx.stroke()

        ctx.fillStyle = 'black'
        ctx.font = `bold ${40 * MainCamera.scale}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(spawnArea.team, (spawnArea.centerX - MainCamera.x) * MainCamera.scale, (spawnArea.centerY - MainCamera.y) * MainCamera.scale)
    }

    if (show('defuseArea')) for (let defuseArea of defuseAreas) {
        const defuseAreaX = (defuseArea.centerX - MainCamera.x) * MainCamera.scale
        const defuseAreaY = (defuseArea.centerY - MainCamera.y) * MainCamera.scale
        const defuseAreaRadius = defuseArea.radius * MainCamera.scale

        ctx.fillStyle = 'rgba(255, 189, 9, 0.2)'
        ctx.beginPath()
        ctx.arc(defuseAreaX, defuseAreaY, defuseAreaRadius, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = 'rgb(255, 169, 9)'
        ctx.beginPath()
        ctx.arc(defuseAreaX, defuseAreaY, defuseAreaRadius, 0, Math.PI * 2)
        ctx.stroke()

        ctx.fillStyle = 'black'
        ctx.font = `bold ${20 * MainCamera.scale}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(defuseArea.for, (defuseArea.centerX - MainCamera.x) * MainCamera.scale, (defuseArea.centerY - MainCamera.y) * MainCamera.scale)
    }

    if (show('wall')) for (let wall of walls) {
        wall.draw(MainCamera)
    }

    if (show('bomb')) for (let bomb of bombs) {
        bomb.draw(MainCamera)
    }

    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = 1;

    // Black grid lines
    if (!outlineMode.checked) {
        for (let x = -offsetX; x <= canvas.width; x += scaledGridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }

        for (let y = -offsetY; y <= canvas.height; y += scaledGridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
    }

    // Draw a highlighted box to show drag area
    if (dragging && Number.isFinite(dragStartX) && Number.isFinite(dragStartY) && placeType.value.trim() != 'spawnArea' && placeType.value.trim() != 'defuseArea') {
        const previewMinX = Math.min(dragStartX!, hoveredCellX) * gridSize
        const previewMinY = Math.min(dragStartY!, hoveredCellY) * gridSize
        const previewWidth = (Math.abs(hoveredCellX - dragStartX!) + 1) * gridSize
        const previewHeight = (Math.abs(hoveredCellY - dragStartY!) + 1) * gridSize

        ctx.fillStyle = 'rgba(255, 255, 255, .25)'
        ctx.fillRect(
            (previewMinX - MainCamera.x) * MainCamera.scale,
            (previewMinY - MainCamera.y) * MainCamera.scale,
            previewWidth * MainCamera.scale,
            previewHeight * MainCamera.scale,
        )
    }

    // Draw a circle to represent the size of a player, or draw a circle to represent the spawn area
    if (placeType.value == 'spawnArea') {
        ctx.fillStyle = spawnAreaTeam.value == 'team1' ? 'rgba(0, 106, 255, 0.1)' : 'rgba(255, 0, 0, 0.1)'
        ctx.fillStyle = spawnAreaTeam.value != 'team2' ? 'rgba(16, 143, 22, 0.1)' : 'rgba(179, 35, 35, 0.1)'
        ctx.beginPath()
        ctx.arc(canvasMouseX, canvasMouseY, spawnAreaRadius * MainCamera.scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = spawnAreaTeam.value == 'team1' ? 'rgba(14, 34, 146, 0.75)' : 'rgba(179, 35, 35, 0.75)'
        ctx.strokeStyle = spawnAreaTeam.value != 'team2' ? 'rgba(16, 143, 22, 0.75)' : 'rgba(179, 35, 35, 0.75)'
        ctx.beginPath()
        ctx.arc(canvasMouseX, canvasMouseY, spawnAreaRadius * MainCamera.scale, 0, Math.PI * 2)
        ctx.stroke()
    } else if (placeType.value == 'defuseArea') {
        ctx.fillStyle = 'rgba(255, 189, 9, 0.2)'
        ctx.beginPath()
        ctx.arc(canvasMouseX, canvasMouseY, spawnAreaRadius * MainCamera.scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = 'rgb(255, 169, 9)'
        ctx.beginPath()
        ctx.arc(canvasMouseX, canvasMouseY, spawnAreaRadius * MainCamera.scale, 0, Math.PI * 2)
        ctx.stroke()
    } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
        ctx.beginPath()
        ctx.arc(canvasMouseX, canvasMouseY, 50 * MainCamera.scale, 0, Math.PI * 2)
        ctx.stroke()
    }

    requestAnimationFrame(main)
}

requestAnimationFrame(main)