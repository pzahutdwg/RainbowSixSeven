import { me, socket } from "./requirements.js"
import type GameState from "./gameState.js"
import Player from "./player.js"
import Camera from "./camera.js";
import Bullet from "./bullet.js";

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

socket.on('gameState', (state: GameState) => {
    console.log(bullets)
    gameState = state
    // Players
    for (let player of state.players) {
        if (!players.some(p => p.id === player.id)) new Player(player.id);
    }

    for (let player of state.players) {
        let clientPlayer = players.find(p => p.id == player.id);
        if (clientPlayer) {
            clientPlayer.x = player.x;
            clientPlayer.y = player.y;
            clientPlayer.team = player.team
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
        let clientBullet = bullets.find(b => b.id == bullet.id);
        if (clientBullet) {
            clientBullet.lastX = bullet.lastX
            clientBullet.lastY = bullet.lastY
            clientBullet.x = bullet.x;
            clientBullet.y = bullet.y;
        }
    }
})

let gameState: GameState | null

export const MainCamera = new Camera(0, 0)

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
    if (gameState && me) {

        MainCamera.focus = me
        MainCamera.update()

        for (let bullet of bullets) bullet.draw(MainCamera)
        for (let player of players) player.draw(MainCamera)

    }

    requestAnimationFrame(main)
}

requestAnimationFrame(main)
