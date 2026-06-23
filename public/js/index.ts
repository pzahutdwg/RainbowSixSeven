import GameState from './gameState.js'
import { me, socket } from './requirements.js'

document.getElementById('1v1')?.addEventListener('click', () => {
    socket.emit('queue1v1')
})

document.getElementById('2v2')?.addEventListener('click', () => {
    socket.emit('queue2v2')
})

socket.on('started', () => window.location.href = '/game')

const playerCount = document.getElementById('playerCount')
socket.on('playersOnline', amount => {
    if (amount <= 1) return playerCount!.innerText = 'You are the only person online, or you are not connected to the server.'
    else return playerCount!.innerText = `There are ${amount} players online (including you).`
})

let gameState: GameState

socket.on('gameState', (state) => {
    gameState = state
    populateLeaderboard(state)
})

const leaderboard = document.getElementById('leaderboard')

function populateLeaderboard(state: GameState) {
    leaderboard!.innerHTML = ''

    for (let player of state.playersInfo.filter(p => p.team == 'team1')) {
        let playerDiv = document.createElement('div')
        playerDiv.innerHTML = `<p>${player.id == (me as any)?.id ? 'You' : player.id}</p>`
        playerDiv.classList.add('team1')
        leaderboard!.appendChild(playerDiv)
    }

    for (let player of state.playersInfo.filter(p => p.team == 'team2')) {
        let playerDiv = document.createElement('div')
        playerDiv.innerHTML = `<p>${player.id == (me as any)?.id ? 'You' : player.id}</p>`
        playerDiv.classList.add('team2')
        leaderboard!.appendChild(playerDiv)
    }

    let waitingDiv = document.createElement('div')
    waitingDiv.innerHTML = `${state.waiting ? 'Waiting for more players...' : 'Starting soon...'}`

    leaderboard?.appendChild(waitingDiv)
}