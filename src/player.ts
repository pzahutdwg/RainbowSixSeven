import type { Socket } from "socket.io"
import { players } from "../index.js"
import { findMatch } from "./match.js"

export default class Player {
    id: number
    socket: Socket

    inGame: boolean

    keys: Record<string, boolean>

    x: number | null
    y: number | null

    constructor(id: number, socket: any) {
        this.id = id
        this.socket = socket

        this.inGame = false

        this.keys = {}
        this.x = null
        this.y = null

        this.setupListeners()
        players.push(this)
    }

    setupListeners() {
        this.socket.on('queue1v1', () => {
            console.log(`Player ${this.id} is queueing a 1v1 match`)
            findMatch(1).join(this)
        })

        this.socket.on('updateInput', keys => this.keys = keys)
    }

    resetSocketListeners() {
        this.socket.removeAllListeners()
        this.setupListeners()
    }

    update() {

    }

    getLineOfSight(): boolean {
        // Function for later to make the array of stuff for the player smaller and to prevent cheating
        return true
    }

    serialize(): SerializedPlayer {
        return {
            x: this.x,
            y: this.y,
            id: this.id
        }
    }
}

export interface SerializedPlayer {
    x: number | null
    y: number | null
    id: number
}