export const canvas = document.getElementById('canvas') as HTMLCanvasElement;
export const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
ctx.imageSmoothingEnabled = false


function resizeCanvas() {
    ctx.imageSmoothingEnabled = false
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

import { me, socket } from "./requirements.js"
import type GameState from "../../shared/gameState.js";
import Player from "./player.js"
import Camera from "./camera.js";
import Bullet from "./bullet.js";
import Gun from "./gun.js";
import Wall from "./wall.js";
import Bomb from "./bomb.js";
import FloorArea from "./floorArea.js";
import { keys } from "./control.js";
import HydratedStory from "../../shared/hydratedStory.js";
import drawHUD from "./overlay.js";
import Mouse from "./mouse.js";
import physicsImages from "./physicsObjects.js";

export let players: Player[] = []
export let bullets: Bullet[] = []
export let stories: HydratedStory[] = []

let alerted = false //! Change later

export const mouse = new Mouse(document)

socket.emit('noReceive')

document.addEventListener('wheel', (event) => {
    if (event.ctrlKey) event.preventDefault()
}, { passive: false })

socket.on('gameState', (state: GameState) => {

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
            clientPlayer.flashBanged = player.flashBanged
            clientPlayer.activeCam = player.activeCam
            clientPlayer.viewingX = player.viewingX
            clientPlayer.viewingY = player.viewingY
            clientPlayer.viewingZ = player.viewingZ

            // Go through the primary gun and secondary gun and apply the properties from the game-state
            for (const slot of ['primary', 'secondary', 'utilGun'] as const) {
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
                        serializedGun.rackTime,
                        serializedGun.maxAmmo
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
                    if (!clientGun.image.src.includes(`${serializedGun.name.toLowerCase().replace(/\s/g, "_")}.png`)) {
                        clientGun.image.src = `./img/guns/${serializedGun.name.toLowerCase().replace(/\s/g, "_")}.png`
                    }
                }
            }

            if (player.selectedWeapon?.name === clientPlayer.primary?.name) {
                clientPlayer.selectedWeapon = clientPlayer.primary
            } else if (player.selectedWeapon?.name === clientPlayer.secondary?.name) {
                clientPlayer.selectedWeapon = clientPlayer.secondary
            } else if (player.selectedWeapon?.name === clientPlayer.utilGun?.name) {
                clientPlayer.selectedWeapon = clientPlayer.utilGun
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

export const MainCamera = new Camera(0, 0)
let xVel = 0
let yVel = 0

let lastFocus: any = { x: null, y: null }

let selectedScreen = ''

let frameCount = 0;
let lastTime = performance.now();
let fps = 0;

function drawShell(x: number, y: number, rotation: number, width: number, height: number) {
    ctx.save()
    ctx.translate(x - MainCamera.x + width / 2, y - MainCamera.y + height / 2)
    ctx.rotate(rotation)
    ctx.fillRect(-width / 2, -height / 2, width, height)
    ctx.strokeRect(-width / 2, -height / 2, width, height)
    ctx.restore()
}

function main() {
    frameCount++;
    const currentTime = performance.now();
    const elapsed = currentTime - lastTime;

    if (elapsed >= 250) {
        fps = Math.round((frameCount * 1000) / elapsed);
        console.log(`FPS: ${fps}`);

        frameCount = 0;
        lastTime = currentTime;
    }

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
    if (gameState && me && stories.length && (gameState.roundWinner || !gameState.roundTransition)) {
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

        if (!me.dead && me.activeCam !== null) {
            MainCamera.focus = {
                x: me.viewingX,
                y: me.viewingY
            }
        }

        MainCamera.update(canvas)

        const floorPadding = 75

        for (let i = 0; i < stories.length; i++) {
            if (i >= me.viewingZ!) continue

            for (let floorArea of stories[i]!.floorAreas)
                floorArea.draw(MainCamera)

            for (let wall of stories[i]!.walls)
                wall.draw(MainCamera)
        }

        if (me.viewingZ !== null) for (let floorArea of stories[me.viewingZ!]!.floorAreas) floorArea.draw(MainCamera)
        for (let wall of stories[me.viewingZ!]!.walls) wall.draw(MainCamera)

        // Draw physics objects
        for (let object of gameState.physicsObjects.filter(o => o.floor === me.viewingZ)) {
            if (object.type === 'shell' || object.type === 'breachingRound') {
                ctx.fillStyle = 'yellow'
                ctx.strokeStyle = 'black'
                drawShell(object.x, object.y, object.rotation, 2 + object.z / 4, 10 + object.z / 4)
            } else if (object.type === 'shotgun shell') {
                ctx.fillStyle = 'red'
                ctx.strokeStyle = 'black'
                drawShell(object.x, object.y, object.rotation, 5 + object.z / 4, 10 + object.z / 4)
            } else {
                ctx.imageSmoothingEnabled = false
                let image = physicsImages[object.type]!
                const width = image.width * MainCamera.scale
                const height = image.height * MainCamera.scale
                ctx.save()
                ctx.translate(
                    (object.x - MainCamera.x) * MainCamera.scale,
                    (object.y - MainCamera.y) * MainCamera.scale
                )
                let rotation = object.rotation + (90 * (Math.PI / 180))
                ctx.rotate(rotation)
                let scaleFactor = 40
                ctx.scale((object.z / scaleFactor) + 1, (object.z / scaleFactor) + 1)
                ctx.drawImage(image, -width / 2, -height / 2, width, height)
                ctx.restore()
                ctx.imageSmoothingEnabled = true
            }
        }

        for (let bomb of stories[me.viewingZ!]!.bombs) bomb.draw(MainCamera)
        for (let bullet of bullets) bullet.draw(MainCamera)
        for (let player of players) if (player.z == me.viewingZ) player.draw(MainCamera)

        for (let effect of gameState.effects.filter(e => e.z === me.viewingZ)) {
            switch (effect.type) {
                case 'z8':
                    ctx.fillStyle = '#958624cf'
                    ctx.strokeStyle = '#5c4113'
                    ctx.beginPath()
                    ctx.arc(effect.x - MainCamera.x, effect.y - MainCamera.y, effect.radius, 0, Math.PI * 2)
                    ctx.fill()
                    ctx.stroke()
                    break
                case 'barbed wire':
                    ctx.fillStyle = '#64696c79'
                    ctx.beginPath()
                    ctx.arc(effect.x - MainCamera.x, effect.y - MainCamera.y, effect.radius, 0, Math.PI * 2)
                    ctx.fill()
                    break
                case 'smoke':
                    ctx.fillStyle = '#454545f3'
                    ctx.beginPath()
                    ctx.arc(effect.x - MainCamera.x, effect.y - MainCamera.y, effect.radius, 0, Math.PI * 2)
                    ctx.fill()
                    break
            }
        }

        for (let i = 0; i < stories.length; i++) {
            if (i <= me.viewingZ!) continue

            const underFloor = stories[i]?.floorAreas.some(area =>
                me.viewingX! >= area.x1 * 50 - floorPadding &&
                me.viewingX! <= area.x2 * 50 + floorPadding &&
                me.viewingY! >= area.y1 * 50 - floorPadding &&
                me.viewingY! <= area.y2 * 50 + floorPadding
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

        // Show guns, ammo, gadgets, and util
        const weaponPanelWidth = 200
        const weaponPanelHeight = 65
        const weaponPanelRightOffset = 25
        const primaryPanelBottomOffset = 175
        const secondaryPanelBottomOffset = 100
        const weaponImageWidth = weaponPanelWidth / 3
        const weaponImageInset = 10
        const gadgetPanelWidth = 180
        const gadgetPanelGap = 25
        const topY = canvas.height - primaryPanelBottomOffset
        const weaponPanelX = canvas.width - weaponPanelRightOffset - weaponPanelWidth
        const secondaryTop = canvas.height - secondaryPanelBottomOffset

        // Draw panels
        ctx.fillStyle = meObj?.selectedWeapon?.name == meObj?.primary!.name ? '#ffffffa4' : '#00000098'
        ctx.fillRect(weaponPanelX, topY, weaponPanelWidth, weaponPanelHeight)

        ctx.fillStyle = meObj?.selectedWeapon?.name == meObj?.secondary!.name ? '#ffffffa4' : '#00000098'
        ctx.fillRect(weaponPanelX, secondaryTop, weaponPanelWidth, weaponPanelHeight)

        // Util & gadgets
        ctx.fillStyle = '#00000098'
        if (me.utilGun && me.selectedWeapon?.name === me.utilGun?.name) ctx.fillStyle = '#ffffffa4'
        ctx.fillRect(weaponPanelX, topY - weaponPanelHeight - 20, weaponPanelWidth, weaponPanelHeight) // Util
        ctx.fillStyle = '#00000098'
        ctx.fillRect(weaponPanelX - gadgetPanelWidth - gadgetPanelGap, topY, gadgetPanelWidth, weaponPanelHeight) // Gadget
        ctx.fillRect(weaponPanelX - gadgetPanelWidth - gadgetPanelGap, secondaryTop, gadgetPanelWidth, weaponPanelHeight) // Drones

        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = '35px sans-serif'

        let utilText = (me.utility?.name === 'M120 CREM' || me.utility?.name === 'Skeleton Key') ? `${me.utilGun?.bulletsInMag} / ${me.utilGun?.maxAmmo}` : me.utilCount

        ctx.fillText(`${utilText}`, weaponPanelX + weaponPanelWidth / 2, topY - weaponPanelHeight - 20 + weaponPanelHeight / 2) // Util count
        ctx.fillText(`${me.gadgetCount}`, weaponPanelX - gadgetPanelWidth - gadgetPanelGap + gadgetPanelWidth / 2, topY + (weaponPanelHeight / 2)) // Gadget count

        let primary = meObj!.primary!.image
        let secondary = meObj!.secondary!.image

        // Images
        const primaryImageHeight = primary.height * (weaponImageWidth / primary.width)
        const secondaryImageHeight = secondary.height * (weaponImageWidth / secondary.width)
        ctx.drawImage(primary, weaponPanelX + weaponImageInset, topY + (weaponPanelHeight - primaryImageHeight) / 2, weaponImageWidth, primaryImageHeight)
        ctx.drawImage(secondary, weaponPanelX + weaponImageInset, secondaryTop + (weaponPanelHeight - secondaryImageHeight) / 2, weaponImageWidth, secondaryImageHeight)

        // Ammo
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'

        ctx.font = '35px sans-serif'
        ctx.fillStyle = meObj?.selectedWeapon!.name == meObj?.primary!.name ? '#000000' : '#ffffff'
        ctx.fillText(`${meObj?.primary?.bulletsInMag}`, weaponPanelX + weaponPanelWidth / 2, topY + weaponPanelHeight - 5)
        ctx.fillStyle = meObj?.selectedWeapon!.name == meObj?.secondary!.name ? '#000000' : '#ffffff'
        ctx.fillText(`${meObj?.secondary?.bulletsInMag}`, weaponPanelX + weaponPanelWidth / 2, secondaryTop + weaponPanelHeight - 5)

        ctx.font = '28px sans-serif'
        ctx.fillStyle = meObj?.selectedWeapon!.name == meObj?.primary!.name ? '#000000' : '#ffffff'
        ctx.fillText(`${me?.primary?.maxAmmo}`, weaponPanelX + weaponPanelWidth / 2 + 50, topY + weaponPanelHeight - 5)
        ctx.fillStyle = meObj?.selectedWeapon!.name == meObj?.secondary!.name ? '#000000' : '#ffffff'
        ctx.fillText(`${me?.secondary?.maxAmmo}`, weaponPanelX + weaponPanelWidth / 2 + 50, secondaryTop + weaponPanelHeight - 5)

        // Show health bar
        ctx.fillStyle = '#00000094'
        ctx.fillRect(50, canvas.height - 70, 200, 20)
        ctx.fillStyle = 'white'
        ctx.textAlign = 'left'
        ctx.fillRect(50, canvas.height - 70, (meObj!.health! / meObj!.maxHealth!) * 200, 20)

        ctx.font = '32px sans-serif'
        ctx.fillText(`${Math.ceil(meObj!.health!)} / ${meObj!.maxHealth!}`, 50, canvas.height - 100)

        // Tooltips
        if (gameState.winCondition == 'bomb' && me.hasDefuser) {
            ctx.font = '20px sans-serif'
            ctx.textAlign = 'left'
            ctx.textBaseline = 'top'
            ctx.fillStyle = 'white'
            ctx.fillText('Press X to drop the defuser.', 300, canvas.height - 70)
        }
        if (gameState.winCondition == 'bomb' && me.canDefuse) {
            ctx.font = '20px sans-serif'
            ctx.textAlign = 'left'
            ctx.textBaseline = 'top'
            ctx.fillStyle = 'white'
            ctx.fillText('Hold F to defuse.', 600, canvas.height - 70)
        }

        // Flashbang white overlay
        if (me.flashBanged > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${me.flashBanged})`
            ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
    }

    if (gameState) drawHUD(selectedScreen, gameState)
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
