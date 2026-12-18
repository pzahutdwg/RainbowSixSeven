import { getCookie, me, setCookie, socket } from './requirements.js'
const winCondition = document.getElementById('winCondition') as HTMLSelectElement
const mode = document.getElementById('mode') as HTMLInputElement

let gameMode = getCookie('gameMode')
if (gameMode) winCondition.value = gameMode

declare global {
    interface Window {
        oauthEnabled: boolean
    }
}

function joinSpecific(id: number) { window.location.href = `/queue?id=${id}` }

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
        matchLine.innerHTML = `<p><strong>id: ${match.id}</strong> - ${match.winCondition} (${match.playerCount} / ${match.winCondition === 'FFA' ? match.mode : match.mode * 2}) - Created ${match.timeCreated} by <strong>${match.creator}</strong><button style="margin-left:2em" class="joinBtn" id="${match.id}">Join</button></p>`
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

const queueButton = document.getElementById('queue') as HTMLButtonElement

queueButton.addEventListener('click', () => {
    let lobbySize = Number(mode.value)
    window.location.href = `/queue?mode=${lobbySize}&winCondition=${winCondition.value}`
})