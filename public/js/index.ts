import { getCookie, me, setCookie, socket } from './requirements.js'
const winCondition = document.getElementById('winCondition') as HTMLSelectElement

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

const playerCount = document.getElementById('playerCount')
socket.on('playersOnline', amount => {
    if (amount <= 1) return playerCount!.innerText = 'You are the only person online, or you are not connected to the server.'
    else return playerCount!.innerText = `There are ${amount} players online (including you).`
})

const username = document.getElementById('username') as HTMLInputElement
const sendUsername = document.getElementById('sendUsername') as HTMLButtonElement

let foo = getCookie('username')
if (foo) username.value = foo

sendUsername.addEventListener('click', (e) => {
    socket.emit('changeUsername', (username.value))
    setCookie('username', username.value, 5)
})

socket.once('you', (me) => username.placeholder = `Playing as "${me.username ? me.username : me.id}"`)