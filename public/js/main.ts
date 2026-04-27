import { socket } from "./requirements.js"
import type GameState from "./gameState.js"
import Player from "./player.js"

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement
export const ctx = canvas.getContext('2d')!

socket.on('gameState', (state: GameState) => {
    gameState = state
})

let gameState: GameState | null

function main() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (gameState) {

        for (let player of gameState.players) player.draw()

    }

    requestAnimationFrame(main)
}

requestAnimationFrame(main)