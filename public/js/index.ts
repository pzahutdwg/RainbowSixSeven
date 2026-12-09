import { getCookie, me, setCookie, socket } from './requirements.js'
const winCondition = document.getElementById('winCondition') as HTMLSelectElement

const playTimeRemaining = document.getElementById('playTimeRemaining')
const payButton = document.getElementById('payForPlayTime') as HTMLButtonElement | null
const paymentStatus = document.getElementById('paymentStatus')
let playTimeEndsAt = 0

function renderPlayTime() {
    if (!playTimeRemaining) return
    const remaining = Math.max(0, playTimeEndsAt - Date.now())
    const seconds = Math.ceil(remaining / 1000)
    playTimeRemaining.textContent = seconds === 0
        ? '00:00 (payment required)'
        : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

if (playTimeRemaining) setInterval(renderPlayTime, 1000)

socket.on('playTime', (paidUntil: number) => {
    playTimeEndsAt = paidUntil
    renderPlayTime()
})

payButton?.addEventListener('click', () => {
    const pin = window.prompt('Enter your Formbar Digipog PIN to pay:')
    if (pin === null) return
    if (!/^\d+$/.test(pin)) {
        if (paymentStatus) paymentStatus.textContent = 'Enter your numeric Formbar Digipog PIN.'
        return
    }

    payButton.disabled = true
    if (paymentStatus) paymentStatus.textContent = 'Processing payment...'
    socket.emit('payForPlayTime', Number(pin))
})

socket.on('paymentResult', (result: { success: boolean; paidUntil?: number; message?: string }) => {
    if (payButton) payButton.disabled = false
    if (result.success && typeof result.paidUntil === 'number') {
        playTimeEndsAt = result.paidUntil
        if (paymentStatus) paymentStatus.textContent = 'Payment successful.'
        renderPlayTime()
    } else if (paymentStatus) {
        paymentStatus.textContent = result.message || 'Payment could not be completed.'
    }
})

socket.on('paymentRequired', () => {
    if (paymentStatus) paymentStatus.textContent = 'Pay to start or join a match.'
})

let gameMode = getCookie('gameMode')
if (gameMode) winCondition.value = gameMode

document.getElementById('1v1')?.addEventListener('click', () => {
    socket.emit('queueMatch', 1, winCondition.value)
    setCookie('gameMode', winCondition.value, 5)
})

document.getElementById('2v2')?.addEventListener('click', () => {
    socket.emit('queueMatch', 2, winCondition.value)
    setCookie('gameMode', winCondition.value, 5)
})

document.getElementById('ffa')?.addEventListener('click', () => {
    socket.emit('queueMatch', 10, 'FFA')
})

function joinSpecific(id: number) { socket.emit('joinSpecific', id) }

const playerCount = document.getElementById('playerCount')
socket.on('playersOnline', amount => {
    if (amount <= 1) return playerCount!.innerText = 'You are the only person online, or you are not connected to the server.'
    else return playerCount!.innerText = `There are ${amount} players online (including you).`
})

const matchList = document.getElementById('matchList') as HTMLDivElement


socket.on('match list', (matches) => {
    matchList.innerHTML = ''
    for (let match of matches) {
        const matchLine = document.createElement('div')
        matchLine.innerHTML = `<p><strong>id: ${match.id}</strong> - ${match.winCondition} (${match.playerCount} / ${match.mode * 2}) - Created ${match.timeCreated} by <strong>${match.creator}</strong><button style="margin-left:2em" class="joinBtn" id="${match.id}">Join</button></p>`
        matchList.appendChild(matchLine)

        const joinBtn = matchLine.querySelector('.joinBtn') as HTMLButtonElement
        joinBtn.addEventListener('click', () => {
            joinSpecific(parseInt(joinBtn.id))
        })
    }
})

const username = document.getElementById('username') as HTMLInputElement
const sendUsername = document.getElementById('sendUsername') as HTMLButtonElement

let foo = getCookie('username')

socket.once('you', (me) => {
    username.placeholder = `Playing as "${foo || me.username || me.id}"`
    if (foo) {
        socket.emit('changeUsername', foo)
    }
})

sendUsername.addEventListener('click', () => {
    const newUsername = username.value

    socket.emit('changeUsername', newUsername)
    setCookie('username', newUsername, 5)

    foo = newUsername
})