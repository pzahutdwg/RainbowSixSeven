import { socket } from "./requirements.js"
import type GameState from "./gameState.js"

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement
export const ctx = canvas.getContext('2d')!

socket.on('gameState', (state: GameState) => {
    for (let player of state.players) {
        player.draw()
    }
})