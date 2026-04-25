import type { Socket } from "socket.io"
import { players } from "../index.js"
import { findMatch } from "./match.js"

export default class Player {
    id: number
    socket: Socket

    constructor(id: number, socket: any) {
        this.id = id
        this.socket = socket

        this.setupListeners()
        players.push(this)
    }

    setupListeners() {
        this.socket.on('queue1v1', () => {
            findMatch(1).join(this)
        })
    }

    serialize(): SerializedPlayer {
        return {

        }
    }
}

export interface SerializedPlayer {

}