const menu = document.getElementById('gameMenu') as HTMLDivElement

function showMenu() {
    menu.style.display = 'block'
}
function hideMenu() {
    menu.style.display = 'none'
}

const spawnButtons = document.querySelectorAll('#spawns button')
const screens = document.querySelectorAll('.screen')
const selectors = document.querySelectorAll('.selector')

const locationsSelector = document.getElementById('locations-select') as HTMLParagraphElement
const operatorsSelector = document.getElementById('operators-select') as HTMLParagraphElement

const locationsScreen = document.getElementById('locations-screen') as HTMLDivElement
const operatorsScreen = document.getElementById('operators-screen') as HTMLDivElement

function hideAll() {
    screens.forEach(el => (el as HTMLDivElement).classList.add('hidden'))
    selectors.forEach(el => (el as HTMLParagraphElement).classList.remove('selected'))
}

function showLocationsScreen() {
    hideAll()
    locationsScreen.classList.remove('hidden')
    locationsSelector.classList.add('selected')
}

function showOperatorsScreen() {
    if (!document.querySelector('#spawns button.selected')) return
    hideAll()
    operatorsScreen.classList.remove('hidden')
    operatorsSelector.classList.add('selected')
}

locationsSelector.addEventListener('click', () => showLocationsScreen())
operatorsSelector.addEventListener('click', () => showOperatorsScreen())

spawnButtons.forEach(el => {
    el.addEventListener('click', () => {
        spawnButtons.forEach(e => e.classList.remove('selected'))
        el.classList.toggle('selected')

        showOperatorsScreen()
    })
})


