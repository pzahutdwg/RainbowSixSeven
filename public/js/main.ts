import { socket } from "./requirements.js"
import type GameState from "./gameState.js"
import Player from "./player.js"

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

function main() {

    ctx!.clearRect(0, 0, canvas.width, canvas.height)

    if (gameState) {

        for (let player of players) player.draw()

    }

    requestAnimationFrame(main)
}

requestAnimationFrame(main)
