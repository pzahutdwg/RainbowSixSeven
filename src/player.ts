import type { Socket } from "socket.io"
import { players } from "../index.js"
import { findMatch } from "./match.js"
import Match from "./match.js"

export default class Player {
    id: number
    socket: Socket
    active: boolean

    inGame: boolean
    match: Match | null = null

    keys: Record<string, boolean>

    x: number | null
    y: number | null
    xVel: number
    yVel: number

    constructor(id: number, socket: any) {
        this.id = id
        this.socket = socket
        this.active = true

        this.inGame = false

        this.keys = {}
        this.x = null
        this.y = null
        this.xVel = 0
        this.yVel = 0

        this.setupListeners()
        players.push(this)
    }

    setupListeners() {
        this.socket.on('queue1v1', () => {
            console.log(`Player ${this.id} is queueing a 1v1 match`)
            findMatch(1).join(this)
        })

        this.socket.on('updateInput', keys => {
            this.keys = keys
        })
    }

    resetSocketListeners() {
        this.socket.removeAllListeners()
        this.setupListeners()
    }

    update() {
        // console.log(this.keys)
        this.inGame = true

        // Vertical movement
        if (this.keys.w) this.yVel -= .1
        else if (this.keys.s) this.yVel += .1
        else this.yVel *= 0.9

        // Horizontal movement
        if (this.keys.a) this.xVel -= .1
        else if (this.keys.d) this.xVel += .1
        else this.xVel *= 0.9

        // Remove all velocity if below threshold
        if (Math.abs(this.yVel) <= 0.1) this.yVel = 0
        if (Math.abs(this.xVel) <= 0.1) this.xVel = 0

        this.x! += this.xVel
        this.y! += this.yVel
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