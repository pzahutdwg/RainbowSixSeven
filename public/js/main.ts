import { me, socket } from "./requirements.js"
import type GameState from "../../shared/gameState.js";
import Player from "./player.js"
import Camera from "./camera.js";
import Bullet from "./bullet.js";
import Gun from "./gun.js";
import Wall from "./wall.js";
import Map from "../../src/map.js";
import Bomb from "./bomb.js";
import FloorArea from "./floorArea.js";
import { keys } from "./control.js";
import HydratedStory from "../../shared/hydratedStory.js";
import Story from "../../shared/story.js";
import Timer from "./timer.js";

export const canvas = document.getElementById('canvas') as HTMLCanvasElement;
export const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

export let players: Player[] = []
export let bullets: Bullet[] = []
export let stories: HydratedStory[] = []

let alerted = false //! Change later
let displayedRound = 1

socket.emit('noReceive')

socket.on('gameState', (state: GameState) => {
    if (state.roundNumber !== displayedRound) {
        displayedRound = state.roundNumber
        matchTimer = null
        defuseTimer = null
    }

    if (state.winner && !alerted) {
        alert(state.winner.id == (me! as Player).id ? 'You win!' : `${state.winner.username ? state.winner.username : state.winner.id} wins!`)
        alerted = true
    }

    gameState = state
    const operatorPicker = document.getElementById('roundOperatorPicker')
    if (operatorPicker) operatorPicker.classList.toggle('visible', state.roundTransition)

    for (let index = players.length - 1; index >= 0; index--) {
        const localPlayer = players[index]
        if (!state.players.some(player => player.id === localPlayer!.id)) {
            players.splice(index, 1)
        }
    }

    // Players
    for (let player of state.players) {
        if (!players.some(p => p.id === player.id)) new Player(player.id);
    }

    for (let player of state.players) {
        let clientPlayer = players.find(p => p.id == player.id);
        if (clientPlayer) {
            clientPlayer.x = player.x
            clientPlayer.y = player.y
            clientPlayer.z = player.z
            clientPlayer.team = player.team
            clientPlayer.dead = player.dead
            clientPlayer.username = player.username
            clientPlayer.health = player.health
            clientPlayer.maxHealth = player.maxHealth
            clientPlayer.hasDefuser = player.hasDefuser
            clientPlayer.kills = player.kills
            clientPlayer.deaths = player.deaths

            // Go through the primary gun and secondary gun and apply the properties from the game-state
            for (const slot of ['primary', 'secondary'] as const) {
                const serializedGun = player[slot]

                if (!serializedGun) {
                    clientPlayer[slot] = null
                    continue
                }

                const clientGun = clientPlayer[slot]
                if (!clientGun || clientGun.name !== serializedGun.name) {
                    clientPlayer[slot] = new Gun(
                        serializedGun.name,
                        serializedGun.magSize,
                        serializedGun.bulletsInMag,
                        serializedGun.bulletInChamber,
                        serializedGun.fullAuto,
                        serializedGun.reloading,
                        serializedGun.reloadTime,
                        serializedGun.racking,
                        serializedGun.rackTime
                    )
                } else {
                    clientGun.magSize = serializedGun.magSize
                    clientGun.bulletsInMag = serializedGun.bulletsInMag
                    clientGun.bulletInChamber = serializedGun.bulletInChamber
                    clientGun.fullAuto = serializedGun.fullAuto
                    clientGun.reloading = serializedGun.reloading
                    clientGun.reloadTime = serializedGun.reloadTime
                    clientGun.racking = serializedGun.racking
                    clientGun.rackTime = serializedGun.rackTime
                    if (!clientGun.image.src.includes(`${serializedGun.name.toLowerCase()}.png`)) {
                        clientGun.image.src = `./img/${serializedGun.name.toLowerCase()}.png`
                    }
                }
            }

            if (player.selectedWeapon?.name === clientPlayer.primary?.name) {
                clientPlayer.selectedWeapon = clientPlayer.primary
            } else if (player.selectedWeapon?.name === clientPlayer.secondary?.name) {
                clientPlayer.selectedWeapon = clientPlayer.secondary
            } else {
                clientPlayer.selectedWeapon = null
            }
        }
    }

    // Bullets
    for (let bullet of state.bullets) {
        if (!bullets.some(b => b.id === bullet.id)) new Bullet(bullet.lastX, bullet.lastY, bullet.x, bullet.y, bullet.id)
    }

    // Splice bullets that don't exist on the server anymore
    bullets.forEach(bullet => {
        if (!state.bullets.some(b => b.id == bullet.id)) bullets.splice(bullets.indexOf(bullet), 1)
    })

    for (let bullet of state.bullets) {
        let clientBullet = bullets.find(b => b.id == bullet.id)
        if (clientBullet) for (let prop in bullet as any) (clientBullet as any)[prop] = (bullet as any)[prop];
    }

    if (state.stories.length) {
        socket.emit('receivedMap')

        stories = state.stories.map(story => ({
            ...story,

            walls: story.walls.map(w =>
                new Wall(
                    w.x1,
                    w.y1,
                    w.x2,
                    w.y2,
                    w.destructible,
                    w.seeThrough,
                    w.color
                )
            ),

            bombs: story.bombs.map(b =>
                new Bomb(
                    b.x,
                    b.y,
                    b.name,
                    b.siteGroup
                )
            ),

            floorAreas: story.floorAreas.map(f =>
                new FloorArea(
                    f.x1,
                    f.y1,
                    f.x2,
                    f.y2,
                    f.color
                )
            )
        }))
    }


})

export let gameState: GameState | null
let defuseTimer: Timer | null = null
let matchTimer: Timer | null = null

export const MainCamera = new Camera(0, 0)
let xVel = 0
let yVel = 0

const swordImg = new Image()
swordImg.src = '/img/swords.png'

const castleImg = new Image()
castleImg.src = '/img/castle.png'

function drawRoundHud() {
    if (!gameState) return

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    if (gameState.winCondition !== 'FFA') {

        ctx.font = 'bold 15px sans-serif'
        ctx.fillText(`ROUND ${gameState.roundNumber}`, canvas.width / 2, 50)

        ctx.font = 'bold 28px sans-serif'

        if (gameState.roundTransition && gameState.roundWinner) {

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

let lastFocus: any = { x: null, y: null }

function main() {
    // Start Grid
    ctx!.clearRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = 'grey'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const gridSize = 50;

    ctx.strokeStyle = "black";
    ctx.lineWidth = 1;

    const offsetX = ((MainCamera.x % gridSize) + gridSize) % gridSize;
    const offsetY = ((MainCamera.y % gridSize) + gridSize) % gridSize;

    for (let x = -offsetX; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = -offsetY; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    /*
    ::::::::::: ::::    :::  ::::::::      :::     ::::    ::::  ::::::::::
        :+:     :+:+:   :+: :+:    :+:   :+: :+:   +:+:+: :+:+:+ :+:
        +:+     :+:+:+  +:+ +:+         +:+   +:+  +:+ +:+:+ +:+ +:+
        +#+     +#+ +:+ +#+ :#:        +#++:++#++: +#+  +:+  +#+ +#++:++#
        +#+     +#+  +#+#+# +#+   +#+# +#+     +#+ +#+       +#+ +#+
        #+#     #+#   #+#+# #+#    #+# #+#     #+# #+#       #+# #+#
    ########### ###    ####  ########  ###     ### ###       ### ##########
    */
    if (gameState && me && stories.length) {
        // Vertical movement
        if (keys.w && !keys.s) yVel -= 5
        else if (keys.s && !keys.w) yVel += 5
        else yVel *= 0.8

        // Horizontal movement
        if (keys.a && !keys.d) xVel -= 5
        else if (keys.d && !keys.a) xVel += 5
        else xVel *= 0.8

        // Remove all velocity if below threshold
        if (Math.abs(yVel) <= 0.1) yVel = 0
        if (Math.abs(xVel) <= 0.1) xVel = 0

        xVel = xVel >= 100 ? 100 : xVel
        xVel = xVel <= -100 ? -100 : xVel
        yVel = yVel >= 100 ? 100 : yVel
        yVel = yVel <= -100 ? -100 : yVel

        let foo = gameState.players.find(p => p.id == me.id)
        if (foo) foo.x = me.y
        let meObj = players.find(p => p.id == (me as any).id)

        lastFocus = meObj!.dead ? players.filter(p => !p.dead && p.team == meObj!.team)[0] || lastFocus : meObj

        MainCamera.focus = lastFocus
        MainCamera.update(canvas)

        const floorPadding = 75

        for (let i = 0; i < stories.length; i++) {
            if (i >= meObj!.z) continue

            for (let floorArea of stories[i]!.floorAreas)
                floorArea.draw(MainCamera)

            for (let wall of stories[i]!.walls)
                wall.draw(MainCamera)
        }

        for (let floorArea of stories[meObj!.z]!.floorAreas) floorArea.draw(MainCamera)
        for (let bomb of stories[meObj!.z]!.bombs) bomb.draw(MainCamera)
        for (let wall of stories[meObj!.z]!.walls) wall.draw(MainCamera)
        for (let bullet of bullets) bullet.draw(MainCamera)
        for (let player of players) player.draw(MainCamera)

        for (let i = 0; i < stories.length; i++) {
            if (i <= meObj!.z) continue

            const underFloor = stories[i]?.floorAreas.some(area =>
                meObj!.x! >= area.x1 * 50 - floorPadding &&
                meObj!.x! <= area.x2 * 50 + floorPadding &&
                meObj!.y! >= area.y1 * 50 - floorPadding &&
                meObj!.y! <= area.y2 * 50 + floorPadding
            )

            if (!underFloor) {
                MainCamera.y += 10
                MainCamera.x -= 10
                ctx.globalAlpha = 0.9
                for (let floorArea of stories[i]!.floorAreas)
                    floorArea.draw(MainCamera)

                for (let wall of stories[i]!.walls)
                    wall.draw(MainCamera)
            } else break
            ctx.globalAlpha = 1
        }

        MainCamera.focus = meObj!.dead ? players.filter(p => !p.dead && p.team == meObj!.team)[0] : meObj

        /*
     ::::::::  :::     ::: :::::::::: :::::::::  :::            :::   :::   :::  ::::::::
    :+:    :+: :+:     :+: :+:        :+:    :+: :+:          :+: :+: :+:   :+: :+:    :+:
    +:+    +:+ +:+     +:+ +:+        +:+    +:+ +:+         +:+   +:+ +:+ +:+  +:+
    +#+    +:+ +#+     +:+ +#++:++#   +#++:++#:  +#+        +#++:++#++: +#++:   +#++:++#++
    +#+    +#+  +#+   +#+  +#+        +#+    +#+ +#+        +#+     +#+  +#+           +#+
    #+#    #+#   #+#+#+#   #+#        #+#    #+# #+#        #+#     #+#  #+#    #+#    #+#
     ########      ###     ########## ###    ### ########## ###     ###  ###     ########
    */

        if (gameState.defusing) {
            ctx.fillStyle = '#00000099'
            ctx.fillRect((canvas.width / 2) - 300, 20, 600, 44)
            ctx.fillStyle = '#ffffff'
            ctx.font = '28px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('Team 1 is planting the defuser.', canvas.width / 2, 42)
        } else if (gameState.disablingDefuser) {
            ctx.fillStyle = '#00000099'
            ctx.fillRect((canvas.width / 2) - 300, 20, 600, 44)
            ctx.fillStyle = '#ffffff'
            ctx.font = '28px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('Team 2 is disabling the defuser.', canvas.width / 2, 42)
        } else if (meObj!.dead) {
            ctx.fillStyle = '#00000099'
            ctx.fillRect((canvas.width / 2) - 300, 20, 600, 44)
            ctx.fillStyle = '#ff0000'
            ctx.font = '28px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('You are dead.', canvas.width / 2, 42)
        }

        if (gameState.defuserDropped || gameState.defuserPlanted) {
            ctx.fillStyle = 'yellow'
            const defuserScreenX = gameState.defuserX - MainCamera.x
            const defuserScreenY = gameState.defuserY - MainCamera.y
            ctx.fillRect(defuserScreenX - 30, defuserScreenY - 20, 60, 40)
            ctx.fillStyle = 'black'
            ctx.font = '16px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('defuser', defuserScreenX, defuserScreenY)
        }

        // Show guns & ammo
        ctx.fillStyle = meObj?.selectedWeapon!.name == meObj?.primary!.name ? '#ffffff3f' : '#00000015'
        ctx.fillRect(canvas.width - 255, canvas.height - 150, 100, 100)
        ctx.fillStyle = meObj?.selectedWeapon!.name == meObj?.secondary!.name ? '#ffffff3f' : '#00000015'
        ctx.fillRect(canvas.width - 150, canvas.height - 150, 100, 100)

        ctx.imageSmoothingEnabled = false
        ctx.drawImage(meObj!.primary!.image, canvas.width - 253, canvas.height - 148, 96, 96)
        ctx.drawImage(meObj!.secondary!.image, canvas.width - 148, canvas.height - 148, 96, 96)
        ctx.imageSmoothingEnabled = true

        ctx.fillStyle = '#00000075'
        ctx.fillRect(canvas.width - 255, canvas.height - 50, 100, 25)
        ctx.fillRect(canvas.width - 150, canvas.height - 50, 100, 25)

        ctx.fillStyle = '#ffffff'
        ctx.font = '16px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${meObj?.primary?.bulletInChamber ? (meObj.primary.bulletsInMag - 1).toString() + ' +1' : meObj?.primary?.bulletsInMag}/${meObj!.primary!.magSize}`, canvas.width - 205, canvas.height - 37.5)
        ctx.fillText(`${meObj?.secondary?.bulletInChamber ? (meObj.secondary.bulletsInMag - 1).toString() + ' +1' : meObj?.secondary?.bulletsInMag}/${meObj!.secondary!.magSize}`, canvas.width - 105, canvas.height - 37.5)

        // Show health bar
        ctx.fillStyle = '#00000094'
        ctx.fillRect(50, canvas.height - 70, 200, 20)
        ctx.fillStyle = 'white'
        ctx.textAlign = 'left'
        ctx.fillRect(50, canvas.height - 70, (meObj!.health! / meObj!.maxHealth!) * 200, 20)

        ctx.font = '32px sans-serif'
        ctx.fillText(`${Math.ceil(meObj!.health!)} / ${meObj!.maxHealth!}`, 50, canvas.height - 100)

        if (gameState.winCondition == 'bomb' && me.hasDefuser) {
            ctx.font = '20px sans-serif'
            ctx.textAlign = 'left'
            ctx.textBaseline = 'top'
            ctx.fillStyle = 'white'
            ctx.fillText('Press X to drop the defuser.', 300, canvas.height - 70)
        }
    }

    drawRoundHud()
    requestAnimationFrame(main)
}

for (const [buttonId, operatorName] of [
    ['roundGuy', 'Guy'],
    ['roundOtherGuy', 'OtherGuy'],
    ['roundSniperGuy', 'SniperGuy']
] as const) {
    document.getElementById(buttonId)?.addEventListener('click', () => {
        socket.emit('chooseOp', operatorName)
    })
}

requestAnimationFrame(main)
