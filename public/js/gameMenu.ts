import { canvas, gameState } from "./main.js"
import { me, socket } from "./requirements.js"

const menu = document.getElementById('gameMenu') as HTMLDivElement

let alreadyShown = false

export function showMenu() {
    if (!alreadyShown) showLocationsScreen()
    alreadyShown = true
    menu.classList.remove('hidden')
    canvas.style.display = 'none'
}
export function hideMenu() {
    alreadyShown = false
    menu.classList.add('hidden')
    canvas.style.display = 'block'
}
const screens = document.querySelectorAll('.screen')
const selectors = document.querySelectorAll('.selector')

const locationsSelector = document.getElementById('locations-select') as HTMLParagraphElement
const operatorsSelector = document.getElementById('operators-select') as HTMLParagraphElement

const locationsScreen = document.getElementById('locations-screen') as HTMLDivElement
const operatorsScreen = document.getElementById('operators-screen') as HTMLDivElement

const spawnsDiv = document.getElementById('spawns') as HTMLDivElement

const opsDiv = document.getElementById('operators') as HTMLDivElement

let selectedSpawn = ''
let selectedOp = ''

function hideAll() {
    screens.forEach(el => (el as HTMLDivElement).classList.add('hidden'))
    selectors.forEach(el => (el as HTMLParagraphElement).classList.remove('selected'))
}

function showLocationsScreen() {
    if (!gameState) return
    hideAll()
    locationsScreen.classList.remove('hidden')
    locationsSelector.classList.add('selected')

    spawnsDiv.innerHTML = '<p>SELECT SPAWN LOCATION</p><button id="random">RANDOM</button>'

    if (me.team == 'team1') {
        for (let location of gameState.mapInfo.spawns) {
            const locationButton = document.createElement('button')
            locationButton.id = location.toLowerCase().replace(/\s/g, "_")
            locationButton.innerText = location
            spawnsDiv.appendChild(locationButton)
            locationButton.addEventListener('click', () => socket.emit('chooseSpawn', location))
        }
    } else {
        for (let location of gameState.mapInfo.sites) {
            const locationButton = document.createElement('button')
            locationButton.id = location.toLowerCase().replace(/\s/g, "_")
            locationButton.innerText = location
            spawnsDiv.appendChild(locationButton)
            locationButton.addEventListener('click', () => socket.emit('chooseSpawn', location))
        }
    }

    let foo = document.getElementById(selectedSpawn)
    if (foo) foo.classList.add('selected')
}

function showOperatorsScreen() {
    if (!gameState) return
    if (!document.querySelector('#spawns button.selected')) return showLocationsScreen()
    hideAll()
    operatorsScreen.classList.remove('hidden')
    operatorsSelector.classList.add('selected')

    opsDiv.innerHTML = ''

    for (let op of gameState.availableOperators.filter(operator => (operator.side == 'Attack' && me.team == 'team1') || operator.side == 'Defense' && me.team == 'team2')) {
        const opBox = document.createElement('div')
        opBox.id = op.name
        opBox.style.backgroundImage = `url("img/icons/operators/${op.name.toLowerCase().replace(/\s/g, "_")}.png")`
        opBox.classList.add('operatorIcon')

        const opName = document.createElement('p')
        opName.innerText = op.name
        opBox.appendChild(opName)
        opsDiv.appendChild(opBox)
    }
}

locationsSelector.addEventListener('click', () => showLocationsScreen())
operatorsSelector.addEventListener('click', () => showOperatorsScreen())

spawnsDiv.addEventListener('click', e => {
    const target = e.target as HTMLElement

    if (!(target instanceof HTMLButtonElement)) return

    selectSpawnButton(target)
})

function selectSpawnButton(el: HTMLButtonElement) {
    spawnsDiv.querySelectorAll('button').forEach(el => el.classList.remove('selected'))
    el.classList.add('selected')

    selectedSpawn = el.id

    showOperatorsScreen()
}

opsDiv.addEventListener('click', e => {
    const target = e.target as HTMLElement

    if (!(target instanceof HTMLDivElement)) return

    selectOperator(target)
})

function selectOperator(el: HTMLDivElement) {
    opsDiv.querySelectorAll('div').forEach(el => el.classList.remove('selected'))
    el.classList.add('selected')

    selectedOp = el.id
    socket.emit('chooseOp', el.id)

    showOperatorsScreen()
}

