import { me, socket } from "./requirements.js"
import type GameState from "./gameState.js"
import Player from "./player.js"
import Camera from "./camera.js";

export const canvas = document.getElementById('canvas') as HTMLCanvasElement;
export const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

export let players: Player[] = []

socket.on('gameState', (state: GameState) => {
    gameState = state;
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
});

let gameState: GameState | null

const MainCamera = new Camera(0, 0)

function main() {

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

    if (gameState && me) {

        MainCamera.focus = me
        MainCamera.update()

        for (let player of players) player.draw(MainCamera)

    }

    requestAnimationFrame(main)
}

requestAnimationFrame(main)
