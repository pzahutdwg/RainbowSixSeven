import Map, { DefuseArea } from "../../src/map.js"
import Bomb from "./bomb.js"
import Camera from "./camera.js"
import FloorArea from "./floorArea.js"
import Mouse from "./mouse.js"
import { socket } from "./requirements.js"
import Wall from "./wall.js"
import HydratedStory from "../../shared/hydratedStory.js"
import { MapInfo } from "../../shared/info.js"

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
const MAX_ZOOM = 5

document.addEventListener('wheel', (e) => {
    e.preventDefault()

    const { x: canvasMouseX, y: canvasMouseY } = getCanvasMousePosition()
    const currentScale = MainCamera.scale
    const nextScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, currentScale * Math.exp(-e.deltaY * 0.0005)))

    if (nextScale === currentScale) return

    MainCamera.zoomTo(nextScale, canvasMouseX, canvasMouseY)
}, { passive: false })

const mouse = new Mouse(document)

const placeType = document.getElementById('placeType') as HTMLSelectElement
const destructibleWalls = document.getElementById('destructibleWalls') as HTMLInputElement
const ssMode = document.getElementById('ss') as HTMLInputElement

const infoType = document.getElementById('infoType') as HTMLSelectElement
const infoName = document.getElementById('mapInfo') as HTMLInputElement
const addInfoButton = document.getElementById('addInfo') as HTMLButtonElement

let mapInfo: MapInfo = {
    sites: [],
    spawns: [],
    name: ''
}

addInfoButton.addEventListener('click', () => {
    switch (infoType.value) {
        case 'spawn':
            mapInfo.spawns.push(infoName.value)
            break
        case 'siteGroup':
            mapInfo.sites.push(infoName.value)
            break
        case 'name':
            mapInfo.name = infoName.value
            break
    }

    updateGroups()
})

let dragging = false
let dragStartX: number | null = null
let dragStartY: number | null = null
let dragEndX: number | null = null
let dragEndY: number | null = null
let spawnAreaRadius: number = 10
let spawnAreaDragStartRadius: number = spawnAreaRadius

let stories: HydratedStory[] = [{
    walls: [],
    floorAreas: [],
    bombs: [],
    spawnAreas: [],
    defuseAreas: [],
    floorLinks: []
}]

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
        stories: stories,
        mapInfo: mapInfo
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

loadBtn.addEventListener('click', () => {

    if (!socket.connected) {
        alert('Not connected to the server')
        return
    }

    socket.emit('requestMap', loadName.value.trim())
})

socket.on('loadMap', (map: any | null) => {
    if (!map) {
        alert(`Map "${loadName.value.trim()}" was not found.`)
        return
    }

    mapInfo = map.mapInfo

    stories = map.stories.map((story: HydratedStory) => ({
        walls: story.walls.map(wall => hydrateEntity(Wall, wall)),
        floorAreas: story.floorAreas.map(area => hydrateEntity(FloorArea, area)),
        bombs: story.bombs.map(bomb => hydrateEntity(Bomb, bomb)),
        spawnAreas: story.spawnAreas ?? [],
        defuseAreas: story.defuseAreas ?? [],
        floorLinks: story.floorLinks ?? []
    }))

    if (map.name) {
        saveName.value = map.name
        loadName.value = map.name
    }

    showingFloor = 0
    floor.value = '0'

    updateGroups()
})

const gridColor = document.getElementById('gridColor') as HTMLInputElement
gridColor.value = 'grey'

export let outlineMode = document.getElementById('outlineMode') as HTMLInputElement

const siteName = document.getElementById('siteName') as HTMLInputElement
const siteGroupName = document.getElementById('siteGroupName') as HTMLSelectElement
const showOnly = document.getElementById('showOnly') as HTMLInputElement
const seeThroughWalls = document.getElementById('seeThroughWalls') as HTMLInputElement
const floor = document.getElementById('floor') as HTMLInputElement
const linkTo = document.getElementById('linkTo') as HTMLInputElement
let showingFloor = (Number(floor.value))

function updateGroups() {
    siteGroupName.innerHTML = '<option value="none">None</option>'
    if (mapInfo.spawns.length) for (let spawn of mapInfo.spawns) {
        let option = document.createElement('option')
        option.value = spawn
        option.innerText = spawn
        siteGroupName.appendChild(option)
    }
    if (mapInfo.sites.length) for (let site of mapInfo.sites) {
        let option = document.createElement('option')
        option.value = site
        option.innerText = site
        siteGroupName.appendChild(option)
    }
}

floor.addEventListener('change', () => {
    const value = Number(floor.value)

    if (Number.isInteger(value) && value >= 0 && value < stories.length) {
        showingFloor = value
    } else {
        floor.value = String(showingFloor)
    }
})

if (!Number.isFinite(showingFloor) || showingFloor > stories.length || showingFloor <= 0) showingFloor = 0; floor.value = '0'

function show(type: string) {
    if (ssMode.checked && !['wall', 'floorArea', 'bomb'].includes(type)) return false

    return showOnly.value == type || showOnly.value == 'all' ||
        (showOnly.value == 'nonBomb' && ['wall', 'floorArea', 'spawnArea', 'floorLink'].some(v => v == type))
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
        case 'a':
            placeType.value = 'spawnArea'
            break
    }
})

const newStoryButton = document.getElementById('newStory') as HTMLButtonElement

function newStory() {
    stories.push({
        walls: [],
        floorAreas: [],
        bombs: [],
        spawnAreas: [],
        defuseAreas: [],
        floorLinks: []
    })

    floor.value = String(stories.length - 1)
    showingFloor = stories.length - 1
}

newStoryButton.addEventListener('click', () => newStory())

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

    // Middle mouse dragging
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

    // Left mouse dragging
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

        // Erase stuff
        if (placeType.value === 'erase') {
            // Remove bombs that overlap with erased area
            if (show('bomb')) stories[showingFloor]!.bombs = stories[showingFloor]!.bombs.filter(bomb => {
                // Bomb occupies cells (bomb.x, bomb.y) to (bomb.x + 1, bomb.y + 1)
                const bombMinX = bomb.x
                const bombMaxX = bomb.x + 1
                const bombMinY = bomb.y
                const bombMaxY = bomb.y + 1

                // Check if bomb overlaps with erased rectangle
                const overlaps = !(bombMaxX <= minX || bombMinX >= maxX + 1 || bombMaxY <= minY || bombMinY >= maxY + 1)
                return !overlaps // Keep stories[showingFloor].bombs that don't overlap
            })

            // Remove walls that overlap with erased area
            if (show('wall')) stories[showingFloor]!.walls = stories[showingFloor]!.walls.filter(wall => {
                const overlaps = !(wall.x2 < minX || wall.x1 > maxX || wall.y2 < minY || wall.y1 > maxY)
                return !overlaps
            })

            // Remove floor areas that overlap with erased area
            if (show('floorArea')) stories[showingFloor]!.floorAreas = stories[showingFloor]!.floorAreas.filter(area => {
                const areaMinX = area.x1
                const areaMaxX = area.x2 + 1
                const areaMinY = area.y1
                const areaMaxY = area.y2 + 1

                // Check if floor area overlaps with erased rectangle
                const overlaps = !(areaMaxX <= minX || areaMinX >= maxX + 1 || areaMaxY <= minY || areaMinY >= maxY + 1)
                return !overlaps // Keep areas that don't overlap
            })

            if (show('spawnArea')) stories[showingFloor]!.spawnAreas = stories[showingFloor]!.spawnAreas.filter(area => {
                const distance = Math.sqrt((area.centerX - worldMouseX) ** 2 + (area.centerY - worldMouseY) ** 2)
                const overlaps = distance <= area.radius
                return !overlaps
            })

            if (show('defuseArea') && stories[showingFloor]!.defuseAreas) stories[showingFloor]!.defuseAreas = stories[showingFloor]!.defuseAreas!.filter((area: DefuseArea) => {
                const distance = Math.sqrt((area.centerX - worldMouseX) ** 2 + (area.centerY - worldMouseY) ** 2)
                const overlaps = distance <= area.radius
                return !overlaps
            })

            // Remove floor links that overlap with erased area
            if (show('floorLink')) stories[showingFloor]!.floorLinks = stories[showingFloor]!.floorLinks.filter(link => {
                const linkMinX = link.x1
                const linkMaxX = link.x2 + 1
                const linkMinY = link.y1
                const linkMaxY = link.y2 + 1

                // Check if floor link overlaps with erased rectangle
                const overlaps = !(linkMaxX <= minX || linkMinX >= maxX + 1 || linkMaxY <= minY || linkMinY >= maxY + 1)
                return !overlaps // Keep links that don't overlap
            })

            // Make walls
        } else if (placeType.value === 'wall') {
            // walls stored in world coordinates
            stories[showingFloor]!.walls.push(new Wall(
                dragStartX!,
                dragStartY!,
                dragEndX!,
                dragEndY!,
                destructibleWalls.checked,
                seeThroughWalls.checked,
                placeColor.value
            ))
            // Make floor areas
        } else if (placeType.value === 'floor area') {
            // floor areas stored in world coordinates
            stories[showingFloor]!.floorAreas.push(new FloorArea(
                dragStartX!,
                dragStartY!,
                dragEndX!,
                dragEndY!,
                placeColor.value
            ))
            // Make floor links
        } else if (placeType.value === 'floorLink') {
            stories[showingFloor]!.floorLinks.push({
                x1: Math.min(dragStartX!, dragEndX),
                x2: Math.max(dragEndX!, dragStartX!),
                y1: Math.min(dragStartY!, dragEndY),
                y2: Math.max(dragEndY!, dragStartY!),
                linkedTo: Number(linkTo.value)
            })
        }
    }

    if (mouse.click &&
        getCanvasMousePosition().x >= 0 && getCanvasMousePosition().x <= canvas.width &&
        getCanvasMousePosition().y >= 0 && getCanvasMousePosition().y <= canvas.height) {
        if (placeType.value == 'bomb') stories[showingFloor]!.bombs.push(new Bomb(hoveredCellX, hoveredCellY, siteName.value, siteGroupName.value))
        if (placeType.value == 'spawnArea') {
            stories[showingFloor]!.spawnAreas.push({
                centerX: worldMouseX,
                centerY: worldMouseY,
                radius: spawnAreaRadius,
                team: spawnAreaTeam.value.trim(),
                siteGroup: siteGroupName.value
            })
        }
        if (placeType.value == 'defuseArea' && stories[showingFloor]?.defuseAreas) {
            stories[showingFloor]!.defuseAreas!.push({
                centerX: worldMouseX,
                centerY: worldMouseY,
                radius: spawnAreaRadius,
                for: siteGroupName.value.trim()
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
    for (let story of stories.filter(s => stories.indexOf(s) <= showingFloor)) {
        let onFloor = story == stories[showingFloor]

        if (show('floorArea')) for (let floorArea of story.floorAreas) {
            ctx.globalAlpha = onFloor ? 1 : 0.5
            floorArea.draw(MainCamera)
            ctx.globalAlpha = 1
        }

        if (show('floorLink') && onFloor) for (let floorLink of story.floorLinks) {
            ctx.fillStyle = 'rgba(0, 238, 255, 0.5)'
            ctx.strokeStyle = 'rgba(0, 238, 255, 1)'
            ctx.fillRect(
                (floorLink.x1 * 50 - MainCamera.x) * MainCamera.scale,
                (floorLink.y1 * 50 - MainCamera.y) * MainCamera.scale,
                ((((floorLink.x2 - floorLink.x1) + 1) * 50) + 1) * MainCamera.scale,
                ((((floorLink.y2 - floorLink.y1) + 1) * 50) + 1) * MainCamera.scale
            )
            ctx.fillStyle = 'black'
            ctx.font = '20px Arial'
            ctx.textBaseline = 'middle'
            ctx.textAlign = 'center'
            ctx.fillText(` Linked to ${floorLink.linkedTo}`,
                ((floorLink.x1 * 50) + (floorLink.x2 - floorLink.x1) * 25 - MainCamera.x) * MainCamera.scale,
                (floorLink.y1 * 50 + (floorLink.y2 - floorLink.y1) * 25 - MainCamera.y) * MainCamera.scale)
        }

        if (show('spawnArea') && onFloor) for (let spawnArea of stories[showingFloor]!.spawnAreas) {
            const spawnAreaX = (spawnArea.centerX - MainCamera.x) * MainCamera.scale
            const spawnAreaY = (spawnArea.centerY - MainCamera.y) * MainCamera.scale
            const spawnAreaRadius = spawnArea.radius * MainCamera.scale
            switch (spawnArea.team) {
                case 'team1':
                    ctx.fillStyle = 'rgba(0, 0, 255, .25)'
                    ctx.strokeStyle = 'rgba(0, 0, 255, 1)'
                    break
                case 'team2':
                    ctx.fillStyle = 'rgba(255, 0, 0, .25)'
                    ctx.strokeStyle = 'rgba(255, 0, 0, 1)'
                    break
                default:
                    ctx.fillStyle = 'rgba(0, 255, 0, 0.25)'
                    ctx.strokeStyle = 'rgba(0, 255, 0, 1)'
                    break
            }
            ctx.beginPath()
            ctx.arc(spawnAreaX, spawnAreaY, spawnAreaRadius, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()

            ctx.fillStyle = 'black'
            ctx.font = `bold ${40 * MainCamera.scale}px sans-serif`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(spawnArea.team, (spawnArea.centerX - MainCamera.x) * MainCamera.scale, (spawnArea.centerY - MainCamera.y) * MainCamera.scale)
            ctx.fillText(spawnArea.siteGroup, (spawnArea.centerX - MainCamera.x) * MainCamera.scale, (spawnArea.centerY - MainCamera.y) * MainCamera.scale + 40 * MainCamera.scale)
        }

        if (show('defuseArea') && onFloor) for (let defuseArea of story.defuseAreas) {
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

        if (show('wall')) for (let wall of story.walls) {
            ctx.globalAlpha = onFloor ? 1 : 0.5
            wall.draw(MainCamera)
            ctx.globalAlpha = 1
        }

        if (show('bomb') && onFloor) for (let bomb of story.bombs) {
            bomb.draw(MainCamera)
        }
    }

    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = 1;

    // Black grid lines
    if (!outlineMode.checked && !ssMode.checked) {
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