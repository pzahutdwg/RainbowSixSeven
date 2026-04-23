import type { Socket } from "socket.io"
import { players } from "../index.js"

export default class Player {
    id: number
    socket: Socket

    constructor(id: number, socket: any) {
        this.id = id
        this.socket = socket

        players.push(this)
    }

    serialize(): SerializedPlayer {
        return {
            
        }
    }
}

export interface SerializedPlayer {

}