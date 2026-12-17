import { getCookie, me, setCookie, socket } from './requirements.js'
const winCondition = document.getElementById('winCondition') as HTMLSelectElement

let gameMode = getCookie('gameMode')
if (gameMode) winCondition.value = gameMode

declare global {
    interface Window {
        oauthEnabled: boolean
    }
}

document.getElementById('1v1')?.addEventListener('click', () => {
    if (window.oauthEnabled) {
        window.location.href = `/pay?mode=1&winCondition=${encodeURIComponent(winCondition.value)}`
        return
    }
    socket.emit('queueMatch', 1, winCondition.value)
    setCookie('gameMode', winCondition.value, 5)
})

document.getElementById('2v2')?.addEventListener('click', () => {
    if (window.oauthEnabled) {
        window.location.href = `/pay?mode=2&winCondition=${encodeURIComponent(winCondition.value)}`
        return
    }
    socket.emit('queueMatch', 2, winCondition.value)
    setCookie('gameMode', winCondition.value, 5)
})

document.getElementById('ffa')?.addEventListener('click', () => {
    if (window.oauthEnabled) {
        window.location.href = '/pay?mode=10&winCondition=FFA'
        return
    }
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
    console.log(me)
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