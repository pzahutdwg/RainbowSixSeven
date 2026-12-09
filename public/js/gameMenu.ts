import type { OperatorInfo } from "../../shared/info.js"
import type GameState from "../../shared/gameState.js"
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
    document.body.style.margin = '0'
    alreadyShown = false
    menu.classList.add('hidden')
    canvas.style.display = 'block'
}
const screens = document.querySelectorAll('.screen')
const selectors = document.querySelectorAll('.selector')

const locationsSelector = document.getElementById('locations-select') as HTMLParagraphElement
const operatorsSelector = document.getElementById('operators-select') as HTMLParagraphElement
const loadoutSelector = document.getElementById('loadout-select') as HTMLParagraphElement
const readySelector = document.getElementById('ready-select') as HTMLParagraphElement

const locationsScreen = document.getElementById('locations-screen') as HTMLDivElement
const operatorsScreen = document.getElementById('operators-screen') as HTMLDivElement
const loadoutScreen = document.getElementById('loadout-screen') as HTMLDivElement
const readyScreen = document.getElementById('ready-screen') as HTMLDivElement

// Operator preview div
const opPreview = document.getElementById('operator-preview') as HTMLDivElement
const opName = document.getElementById('operator-name') as HTMLParagraphElement
const opOrigin = document.getElementById('operator-origin') as HTMLParagraphElement
const opIcon = document.getElementById('operator-icon') as HTMLDivElement
const opSpecialties = document.getElementById('specialties-list') as HTMLDivElement
const opAbility = document.getElementById('ability-name') as HTMLHeadingElement
const abilityDescription = document.getElementById('ability-description') as HTMLParagraphElement
const primaries = document.getElementById('operator-primaries') as HTMLDivElement
const secondaries = document.getElementById('operator-secondaries') as HTMLDivElement
const gadgets = document.getElementById('operator-gadgets') as HTMLDivElement

// Loadout screen
const primaryImage = document.getElementById('primaryImage') as HTMLDivElement
const primaryName = document.getElementById('primaryName') as HTMLParagraphElement
const secondaryImage = document.getElementById('secondaryImage') as HTMLDivElement
const secondaryName = document.getElementById('secondaryName') as HTMLParagraphElement
const abilityName = document.getElementById('abilityName') as HTMLParagraphElement
const gadgetName = document.getElementById('gadgetName') as HTMLParagraphElement
const spawnsDiv = document.getElementById('spawns') as HTMLDivElement
const confirmLoadoutBtn = document.getElementById('confirmLoadout') as HTMLParagraphElement

const opsDiv = document.getElementById('operators') as HTMLDivElement

let selectedSpawn = ''
let selectedOp = ''
socket.once('gameState', (state) => selectedOp = state.availableOperators.find((o: OperatorInfo) => (o.side === 'Defense' && me.team === 'team2') || (o.side === 'Attack' && me.team === 'team1')))

function hideAll() {
    screens.forEach(el => (el as HTMLDivElement).classList.add('hidden'))
    selectors.forEach(el => (el as HTMLParagraphElement).classList.remove('selected'))
}

/*
:::        ::::::::   ::::::::      ::: ::::::::::: ::::::::::: ::::::::  ::::    :::  ::::::::
:+:       :+:    :+: :+:    :+:   :+: :+:   :+:         :+:    :+:    :+: :+:+:   :+: :+:    :+:
+:+       +:+    +:+ +:+         +:+   +:+  +:+         +:+    +:+    +:+ :+:+:+  +:+ +:+
+#+       +#+    +:+ +#+        +#++:++#++: +#+         +#+    +#+    +:+ +#+ +:+ +#+ +#++:++#++
+#+       +#+    +#+ +#+        +#+     +#+ +#+         +#+    +#+    +#+ +#+  +#+#+#        +#+
#+#       #+#    #+# #+#    #+# #+#     #+# #+#         #+#    #+#    #+# #+#   #+#+# #+#    #+#
########## ########   ########  ###     ### ###     ########### ########  ###    ####  ########
*/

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

function getOpInfo(name: string) {
    return gameState!.availableOperators.find(op => op.name == name)
}

function getGunImagePath(name: string) {
    return `img/guns/${name.toLowerCase().replace(/\s/g, "_")}.png`
}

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

/*
 ::::::::  :::::::::  :::::::::: :::::::::      ::: ::::::::::: ::::::::  :::::::::   ::::::::
:+:    :+: :+:    :+: :+:        :+:    :+:   :+: :+:   :+:    :+:    :+: :+:    :+: :+:    :+:
+:+    +:+ +:+    +:+ +:+        +:+    +:+  +:+   +:+  +:+    +:+    +:+ +:+    +:+ +:+
+#+    +:+ +#++:++#+  +#++:++#   +#++:++#:  +#++:++#++: +#+    +#+    +:+ +#++:++#:  +#++:++#++
+#+    +#+ +#+        +#+        +#+    +#+ +#+     +#+ +#+    +#+    +#+ +#+    +#+        +#+
#+#    #+# #+#        #+#        #+#    #+# #+#     #+# #+#    #+#    #+# #+#    #+# #+#    #+#
 ########  ###        ########## ###    ### ###     ### ###     ########  ###    ###  ########
*/

function showOperatorsScreen() {
    if (!gameState) return
    if (!document.querySelector('#spawns button.selected')) return showLocationsScreen()
    hideAll()
    operatorsScreen.classList.remove('hidden')
    operatorsSelector.classList.add('selected')

    opsDiv.innerHTML = ''

    for (let op of gameState.availableOperators.filter(operator =>
        (operator.side == 'Attack' && me.team == 'team1') || operator.side == 'Defense' && me.team == 'team2' || gameState!.winCondition === 'FFA')
    ) {
        const opBox = document.createElement('div')
        opBox.id = op.name
        opBox.style.backgroundImage = `url("img/icons/operators/${op.name.toLowerCase().replace(/\s/g, "_")}.png")`
        opBox.classList.add('operatorIcon')

        const opName = document.createElement('p')
        opName.innerText = op.name
        opBox.appendChild(opName)
        opsDiv.appendChild(opBox)
    }

    // Operator preview
    let op = getOpInfo(selectedOp)
    if (!op) return
    opName.innerText = op.name.toUpperCase()
    opOrigin.innerText = op.origin.toUpperCase()
    opIcon.style.backgroundImage = `url("img/icons/operators/${op.name.toLowerCase().replace(/\s/g, "_")}.png")`
    opSpecialties.innerHTML = ''

    for (let specialty of op.specialties) {
        let el = document.createElement('p')
        el.classList.add('operator-specialty')
        el.innerText = specialty.toUpperCase()
        opSpecialties.appendChild(el)
    }

    opAbility.innerText = op.utility.name
    abilityDescription.innerText = op.utility.description

    primaries.innerHTML = ''
    secondaries.innerHTML = ''
    gadgets.innerHTML = ''

    for (let gun of op.primaries) {
        const el = document.createElement('div')
        el.classList.add('operator-tool')

        const type = document.createElement('p')
        type.classList.add('tool-type')
        type.innerText = gun.type.toUpperCase()

        const name = document.createElement('p')
        name.classList.add('tool-name')
        name.innerText = gun.name.toUpperCase()

        el.appendChild(type)
        el.appendChild(name)

        primaries.appendChild(el)
    }

    for (let gun of op.secondaries) {
        const el = document.createElement('div')
        el.classList.add('operator-tool')

        const type = document.createElement('p')
        type.classList.add('tool-type')
        type.innerText = gun.type.toUpperCase()

        const name = document.createElement('p')
        name.classList.add('tool-name')
        name.innerText = gun.name.toUpperCase()

        el.appendChild(type)
        el.appendChild(name)

        secondaries.appendChild(el)
    }

    for (let gadget of op.gadgets) {
        const el = document.createElement('div')
        el.classList.add('operator-tool')

        const type = document.createElement('p')
        type.classList.add('tool-type')
        type.innerText = 'GADGET'

        const name = document.createElement('p')
        name.classList.add('tool-name')
        name.innerText = gadget.gadget.name.toUpperCase()

        el.appendChild(type)
        el.appendChild(name)

        gadgets.appendChild(el)
    }
}

opsDiv.addEventListener('click', e => {
    const target = e.target as HTMLElement

    if (!(target instanceof HTMLDivElement)) return

    selectOperator(target)
    showLoadoutScreen()
})

opsDiv.addEventListener('mouseover', e => {
    const target = e.target as HTMLElement

    if (!(target instanceof HTMLDivElement)) return

    selectOperator(target)
})

function selectOperator(el: HTMLDivElement) {
    opsDiv.querySelectorAll('div').forEach(el => el.classList.remove('selected'))
    el.classList.add('selected')
    let foo = selectedOp

    selectedOp = el.id
    socket.emit('chooseOp', el.id)
    if (selectedOp !== foo) showOperatorsScreen()
}

/*
:::        ::::::::      :::     :::::::::   ::::::::  :::    ::: :::::::::::
:+:       :+:    :+:   :+: :+:   :+:    :+: :+:    :+: :+:    :+:     :+:
+:+       +:+    +:+  +:+   +:+  +:+    +:+ +:+    +:+ +:+    +:+     +:+
+#+       +#+    +:+ +#++:++#++: +#+    +:+ +#+    +:+ +#+    +:+     +#+
+#+       +#+    +#+ +#+     +#+ +#+    +#+ +#+    +#+ +#+    +#+     +#+
#+#       #+#    #+# #+#     #+# #+#    #+# #+#    #+# #+#    #+#     #+#
########## ########  ###     ### #########   ########   ########      ###
*/

let selectedPrimary = 0
let selectedSecondary = 0
let selectedGadget = 0

const nextPrimary = document.getElementById('nextPrimary') as HTMLButtonElement
const previousPrimary = document.getElementById('previousPrimary') as HTMLButtonElement
const nextSecondary = document.getElementById('nextSecondary') as HTMLButtonElement
const previousSecondary = document.getElementById('previousSecondary') as HTMLButtonElement
const nextGadget = document.getElementById('nextGadget') as HTMLButtonElement
const previousGadget = document.getElementById('previousGadget') as HTMLButtonElement

const primaryDamage = document.getElementById('primaryDamage') as HTMLParagraphElement
const primaryFireRate = document.getElementById('primaryFireRate') as HTMLParagraphElement
const primaryDestruction = document.getElementById('primaryDestruction') as HTMLParagraphElement
const primarySpread = document.getElementById('primarySpread') as HTMLParagraphElement

const secondaryDamage = document.getElementById('secondaryDamage') as HTMLParagraphElement
const secondaryFireRate = document.getElementById('secondaryFireRate') as HTMLParagraphElement
const secondaryDestruction = document.getElementById('secondaryDestruction') as HTMLParagraphElement
const secondarySpread = document.getElementById('secondarySpread') as HTMLParagraphElement

const loadoutOpName = document.getElementById('loadoutOpName') as HTMLParagraphElement
const loadoutOpOrigin = document.getElementById('loadoutOpOrigin') as HTMLParagraphElement

function showLoadoutScreen() {
    if (!gameState) return
    if (!document.querySelector('#spawns button.selected')) return showLocationsScreen()
    if (!selectedOp) return showOperatorsScreen()
    hideAll()

    loadoutScreen.classList.remove('hidden')
    loadoutSelector.classList.add('selected')

    const op = getOpInfo(selectedOp)
    if (!op) return showOperatorsScreen()

    // Reset an invalid index instead of recursively calling this function forever.
    if (selectedPrimary >= op.primaries.length) selectedPrimary = 0

    const primary = op.primaries[selectedPrimary]
    if (!primary) return

    primaryImage.style.backgroundImage = `url("${getGunImagePath(primary.name)}")`
    primaryName.innerText = primary.name

    if (selectedSecondary >= op.secondaries.length) selectedSecondary = 0
    const secondary = op.secondaries[selectedSecondary]
    if (!secondary) return

    secondaryImage.style.backgroundImage = `url("${getGunImagePath(secondary.name)}")`
    secondaryName.innerText = secondary.name

    abilityName.innerText = op.utility.name

    if (selectedGadget >= op.gadgets.length) selectedGadget = 0
    const gadget = op.gadgets[selectedGadget]
    if (!gadget) return

    gadgetName.innerText = gadget.gadget.name

    primaryDamage.innerText = String(op.primaries[selectedPrimary]!.closeDamage)
    primaryFireRate.innerText = String(op.primaries[selectedPrimary]!.fullAuto ? op.primaries[selectedPrimary]!.fireRate + ' RPM' : 'SINGLE SHOT')
    primaryDestruction.innerText = String(op.primaries[selectedPrimary]!.destruction.toUpperCase())
    primarySpread.innerText = `${op.primaries[selectedPrimary]!.spread}°`

    secondaryDamage.innerText = String(op.secondaries[selectedSecondary]!.closeDamage)
    secondaryFireRate.innerText = String(op.secondaries[selectedSecondary]!.fullAuto ? op.secondaries[selectedSecondary]!.fireRate + ' RPM' : 'SINGLE SHOT')
    secondaryDestruction.innerText = String(op.secondaries[selectedSecondary]!.destruction.toUpperCase())
    secondarySpread.innerText = `${op.secondaries[selectedSecondary]!.spread}°`

    loadoutOpName.innerText = op.name
    loadoutOpOrigin.innerText = op.origin
}

confirmLoadoutBtn.addEventListener('click', () => {
    let op = getOpInfo(selectedOp)!
    socket.emit('choosePrimary', op.primaries[selectedPrimary]?.name)
    socket.emit('chooseSecondary', op.secondaries[selectedSecondary]?.name)
    socket.emit('chooseGadget', op.gadgets[selectedGadget]?.gadget.name)
    showReadyScreen()
})

nextPrimary.addEventListener('click', () => {
    if (selectedPrimary < getOpInfo(selectedOp)!.primaries.length - 1) {
        selectedPrimary++
        showLoadoutScreen()
    }
})

previousPrimary.addEventListener('click', () => {
    if (selectedPrimary > 0) {
        selectedPrimary--
        showLoadoutScreen()
    }
})

nextSecondary.addEventListener('click', () => {
    if (selectedSecondary < getOpInfo(selectedOp)!.secondaries.length - 1) {
        selectedSecondary++
        showLoadoutScreen()
    }
})

previousSecondary.addEventListener('click', () => {
    if (selectedSecondary > 0) {
        selectedSecondary--
        showLoadoutScreen()
    }
})

nextGadget.addEventListener('click', () => {
    if (selectedGadget < getOpInfo(selectedOp)!.gadgets.length - 1) {
        selectedGadget++
        showLoadoutScreen()
    }
})

previousGadget.addEventListener('click', () => {
    if (selectedGadget > 0) {
        selectedGadget--
        showLoadoutScreen()
    }
})

/*
:::::::::  ::::::::::     :::     :::::::::  :::   :::
:+:    :+: :+:          :+: :+:   :+:    :+: :+:   :+:
+:+    +:+ +:+         +:+   +:+  +:+    +:+  +:+ +:+
+#++:++#:  +#++:++#   +#++:++#++: +#+    +:+   +#++:
+#+    +#+ +#+        +#+     +#+ +#+    +#+    +#+
#+#    #+# #+#        #+#     #+# #+#    #+#    #+#
###    ### ########## ###     ### #########     ###
*/

function showReadyScreen() {
    if (!gameState) return
    if (!document.querySelector('#spawns button.selected')) return showLocationsScreen()
    if (!selectedOp) return showOperatorsScreen()
    hideAll()

    readyScreen.classList.remove('hidden')
    readySelector.classList.add('selected')

    renderReadyPlayers(gameState)
}

function renderReadyPlayers(state: GameState) {
    readyScreen.innerHTML = ''

    for (let player of state.playersInfo.filter(p => p.team === me.team && p.operator)) {

        const opProfile = document.createElement('div')
        opProfile.classList.add('readyOpProfile')

        const bottom = document.createElement('div')
        bottom.classList.add('readyOpBottom')

        const opName = document.createElement('p')
        opName.innerText = player.operator!
        opName.classList.add('readyOpName')

        const userName = document.createElement('p')
        userName.classList.add('readyUsername')
        userName.innerText = player.username || String(player.id)

        bottom.appendChild(opName)
        bottom.appendChild(userName)

        if (me.team === 'team1') {
            const spawn = document.createElement('p')
            spawn.classList.add('readyOpSpawn')
            spawn.innerText = player.spawn!
            bottom.appendChild(spawn)
        }

        opProfile.appendChild(bottom)
        readyScreen.appendChild(opProfile)
    }
}

socket.on('gameState', (state: GameState) => {
    if (!readyScreen.classList.contains('hidden')) renderReadyPlayers(state)
})

locationsSelector.addEventListener('click', () => showLocationsScreen())
operatorsSelector.addEventListener('click', () => showOperatorsScreen())
loadoutSelector.addEventListener('click', () => showLoadoutScreen())
