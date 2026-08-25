import { me, socket } from './requirements.js'
const winCondition = document.getElementById('winCondition') as HTMLSelectElement

document.getElementById('1v1')?.addEventListener('click', () => {
    socket.emit('queueMatch', 1, winCondition.value)
})

document.getElementById('2v2')?.addEventListener('click', () => {
    socket.emit('queueMatch', 2, winCondition.value)
})

const playerCount = document.getElementById('playerCount')
socket.on('playersOnline', amount => {
    if (amount <= 1) return playerCount!.innerText = 'You are the only person online, or you are not connected to the server.'
    else return playerCount!.innerText = `There are ${amount} players online (including you).`
})

const username = document.getElementById('username') as HTMLInputElement
const sendUsername = document.getElementById('sendUsername') as HTMLButtonElement

sendUsername.addEventListener('click', (e) => {
    socket.emit('changeUsername', (username.value))
})

socket.once('you', (me) => username.placeholder = `Playing as "${me.username ? me.username : me.id}"`)