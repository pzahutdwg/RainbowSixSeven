import { randomBytes } from "node:crypto"
import GameState from "../../shared/gameState.js"
import Button, { defaultDraw } from "./button.js"
import { me } from "./requirements.js"
import Timer from "./timer.js"

const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D

export let defuseTimer: Timer | null = null
export let matchTimer: Timer | null = null

const swordImg = new Image()
swordImg.src = '/img/icons/swords.png'

const castleImg = new Image()
castleImg.src = '/img/icons/castle.png'

export default function drawHUD(selectedScreen: string, gameState: GameState) {
    if (true) { //! CHANGE LATER
        // if (gameState.roundTransition) {

        ctx.fillStyle = '#405684'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 30px sans-serif'
        ctx.fillStyle = 'white'

        let y = canvas.height / 8
        ctx.fillText('LOCATIONS', canvas.width / 8, y)
        ctx.fillText('OPERATORS', canvas.width / 4, y)
        ctx.fillText('LOADOUT', canvas.width * (3 / 8), y)
        ctx.fillText('READY', canvas.width / 2, y)

        ctx.strokeStyle = '#8f8f8f'
        ctx.beginPath()
        ctx.moveTo(canvas.width / 8 - 100, y + 25)
        ctx.lineTo(canvas.width / 2 - 50, y + 25)
        ctx.stroke()

        switch (selectedScreen) {
            case 'locations':
                drawLocationsScreen()
                break
            case 'operators':
                drawOperatorsScreen()
                break
            case 'loadout':
                drawLoadoutScreen()
                break
            case 'ready':
                drawReadyScreen()
                break
            default:
                drawLocationsScreen()
                break

        }
    }

    drawTop(gameState)
}

/*
::::::::::: ::::::::  :::::::::
    :+:    :+:    :+: :+:    :+:
    +:+    +:+    +:+ +:+    +:+
    +#+    +#+    +:+ +#++:++#+
    +#+    +#+    +#+ +#+
    #+#    #+#    #+# #+#
    ###     ########  ###
*/

let displayedRound = 1

function drawTop(gameState: GameState) {
    if (gameState.roundNumber !== displayedRound) {
        displayedRound = gameState.roundNumber
        matchTimer = null
        defuseTimer = null
    }

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    if (gameState.winCondition !== 'FFA') {

        ctx.font = 'bold 15px sans-serif'
        ctx.fillStyle = 'white'
        ctx.fillText(`ROUND ${gameState.roundNumber}`, canvas.width / 2, 50)

        ctx.font = 'bold 28px sans-serif'

        if (gameState.roundWinner) {

            ctx.font = 'bold 40px sans-serif'
            if (gameState?.teamsSwitched) {
                ctx.fillStyle = me.team == 'team1' ? '#9b0000' : '#0043a7'
            } else {
                ctx.fillStyle = me.team == 'team1' ? '#0043a7' : '#9b0000'
            }

            ctx.fillText('YOUR TEAM', canvas.width / 2, canvas.height / 2 - 50)

            ctx.font = 'bold 50px sans-serif'
            ctx.fillStyle = '#ffffff'
            ctx.fillText(`${gameState.roundWinner == me.team ? 'WON' : 'LOST'}  ROUND ${gameState.roundsCompleted}`, canvas.width / 2, canvas.height / 2)
        }

        // Draw player boxes
        ctx.fillStyle = 'rgba(31, 90, 121, 0.8)'
        ctx.fillRect(canvas.width / 2 - 400, 0, 350, 50)
        ctx.fillStyle = 'rgb(24, 58, 76)'
        ctx.fillRect(canvas.width / 2 - 140, 0, 90, 50)


        ctx.fillStyle = 'rgba(92, 44, 36, 0.8)'
        ctx.fillRect(canvas.width / 2 + 50, 0, 350, 50)
        ctx.fillStyle = 'rgb(86, 36, 27)'
        ctx.fillRect(canvas.width / 2 + 50, 0, 90, 50)

        let x = !gameState.teamsSwitched ? canvas.width / 2 - 135 : canvas.width / 2 + 95
        ctx.drawImage(swordImg, x, 5, 40, 40)
        x = gameState.teamsSwitched ? canvas.width / 2 - 135 : canvas.width / 2 + 100
        ctx.drawImage(castleImg, x, 5, 40, 40)

        let leftTeamPlayers = 0
        let rightTeamPlayers = 0

        for (let i = 0; i < gameState.playersInfo.length; i++) {
            let pi = gameState.playersInfo
            let player = pi[i]!
            const isLeftTeam = gameState.teamsSwitched
                ? player.team == 'team2'
                : player.team == 'team1'

            ctx.strokeStyle = 'black'
            ctx.fillStyle = isLeftTeam ? 'blue' : 'red'
            if (player.dead) ctx.fillStyle = 'grey'

            let x = isLeftTeam
                ? canvas.width / 2 - 190 - leftTeamPlayers++ * 52
                : canvas.width / 2 + 145 + rightTeamPlayers++ * 52
            ctx.fillRect(x, 2.5, 45, 45)
            ctx.strokeRect(x, 2.5, 45, 45)
        }
    }

    if (gameState.defuserPlanted) {
        if (defuseTimer === null) defuseTimer = new Timer(30, 1000)
        ctx.fillStyle = 'red'
        ctx.font = 'bold 28px sans-serif'
        ctx.fillText(`${defuseTimer.time}`, canvas.width / 2, 25)
    } else {

        if (matchTimer === null) matchTimer = new Timer(120, 1000)
        ctx.fillStyle = 'white'
        ctx.font = 'bold 28px sans-serif'

        ctx.fillText(`${Math.max(Math.floor(matchTimer.time / 60), 0)}:${matchTimer.time % 60 < 10 ? '0' + Math.max(matchTimer.time % 60, 0) : matchTimer.time % 60}`, canvas.width / 2, 25)
    }

    if (gameState.winCondition == 'FFA') return

    ctx.fillStyle = 'white'
    ctx.fillText(`${gameState.teamsSwitched ? gameState.team2Points : gameState.team1Points}`, canvas.width / 2 - 75, 25)
    ctx.fillText(`${gameState.teamsSwitched ? gameState.team1Points : gameState.team2Points}`, canvas.width / 2 + 75, 25)

}

/*
 ::::::::   ::::::::  :::::::::  :::::::::: :::::::::: ::::    :::  ::::::::
:+:    :+: :+:    :+: :+:    :+: :+:        :+:        :+:+:   :+: :+:    :+:
+:+        +:+        +:+    +:+ +:+        +:+        :+:+:+  +:+ +:+
+#++:++#++ +#+        +#++:++#:  +#++:++#   +#++:++#   +#+ +:+ +#+ +#++:++#++
       +#+ +#+        +#+    +#+ +#+        +#+        +#+  +#+#+#        +#+
#+#    #+# #+#    #+# #+#    #+# #+#        #+#        #+#   #+#+# #+#    #+#
 ########   ########  ###    ### ########## ########## ###    ####  ########
*/

// Buttons
const randomButton = new Button(50, 210, 300, 50, 'RANDOM', 'white', '#08080864', () => { console.log('click') }, () => { }, () => { })
randomButton.draw = () => { defaultDraw(randomButton); randomButton.backgroundColor = '#08080864' }
randomButton.hoverDraw = () => { (defaultDraw(randomButton)); randomButton.backgroundColor = '#69686864' }

function drawLocationsScreen() {
    ctx.fillStyle = 'white'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'

    ctx.fillText('SELECT SPAWN LOCATION', 50, canvas.height / 5)

    randomButton.update()
    randomButton.draw()
}

function drawOperatorsScreen() {

}

function drawLoadoutScreen() {

}

function drawReadyScreen() {

}