import GameState from '../../shared/gameState.js'
import { me, socket } from './requirements.js'
let gameState: GameState

const leaderboard = document.getElementById('leaderboard')

function populateLeaderboard(state: GameState) {
    leaderboard!.innerHTML = ''

    for (let player of state.playersInfo.filter(p => p.team == 'team1')) {
        let playerDiv = document.createElement('div')
        playerDiv.innerHTML = `<p>${player.id == (me as any)?.id ? `You (${player.username ? player.username : player.id})` : player.username ? player.username : player.id}</p>`
        playerDiv.classList.add('team1')
        leaderboard!.appendChild(playerDiv)
    }

    for (let player of state.playersInfo.filter(p => p.team == 'team2')) {
        let playerDiv = document.createElement('div')
        playerDiv.innerHTML = `<p>${player.id == (me as any)?.id ? `You (${player.username ? player.username : player.id})` : player.username ? player.username : player.id}</p>`
        playerDiv.classList.add('team2')
        leaderboard!.appendChild(playerDiv)
    }

    let waitingDiv = document.createElement('div')
    waitingDiv.innerHTML = `${state.waiting ? 'Waiting for more players...' : 'Starting soon...'}`

    leaderboard?.appendChild(waitingDiv)

    const switchRequests = document.getElementById('teamSwitchRequests')
    if (switchRequests) {
        switchRequests.innerHTML = ''
        for (const request of state.teamSwitchRequests) {
            const requestDiv = document.createElement('p')
            requestDiv.textContent = `${request.username || request.id} wants to switch teams`
            switchRequests.appendChild(requestDiv)
        }
    }
}

const guyBtn = document.getElementById('guy') as HTMLButtonElement
const otherGuyBtn = document.getElementById('otherGuy') as HTMLButtonElement
const sniperGuyBtn = document.getElementById('sniperGuy') as HTMLButtonElement

guyBtn.addEventListener('click', () => { socket.emit('chooseOp', 'Guy') })
otherGuyBtn.addEventListener('click', () => socket.emit('chooseOp', 'OtherGuy'))
sniperGuyBtn.addEventListener('click', () => socket.emit('chooseOp', 'SniperGuy'))

const switchTeamButton = document.getElementById('switchTeam') as HTMLButtonElement
switchTeamButton.addEventListener('click', () => socket.emit('requestTeamSwitch'))

socket.on('gameState', (state) => {
    gameState = state
    populateLeaderboard(state)
})

socket.once('you', () => socket.emit('requestGameState'))

const matchStatusHeader = document.getElementById('matchStatus') as HTMLHeadElement

const leaveButton = document.getElementById('leave') as HTMLButtonElement
leaveButton.addEventListener('click', (e) => {
    socket.emit('leaveLobby')
})

socket.on('starting', () => {
    matchStatusHeader.innerText = 'Match starting.'
})  