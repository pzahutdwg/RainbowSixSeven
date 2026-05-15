import { matches } from "../index.js"
import Bullet, { SerializedBullet } from "./bullet.js"
import Config from "./config.js"
import { Rifle } from "./gun.js"
import { Guy } from "./operator.js"
import Player, { SerializedPlayer } from "./player.js"

export default class Match {
    mode: number
    players: Player[] = []
    gameStateInterval: NodeJS.Timeout | null = null
    waiting: boolean = true
    startCountdown: NodeJS.Timeout | null = null
    tick: number = 0

    team1: Player[] = []
    team2: Player[] = []

    bullets: Bullet[] = []
    bulletIterator: number = 0

    constructor(mode: number) {
        this.mode = mode // Represents the amount of players on one team. For example, mode would be 1 if you are playing a 1v1.
        matches.push(this)
    }

    join(player: Player) {
        if (this.players.length >= this.mode * 2) return
        if (this.players.some(p => p.id == player.id)) return

        this.players.push(player)
        player.socket.emit('youJoined')

        if (this.team1.length < this.mode) {
            this.team1.push(player)
            player.team = 'team1'
        }

        else if (this.team2.length < this.mode) {
            this.team2.push(player)
            player.team = 'team2'
        }

        if (this.players.length == this.mode * 2) {
            console.log(`Enough players in match.`)
            this.players.forEach(p => p.socket.emit('starting'))
            this.startCountdown = setTimeout(this.start.bind(this), 5 * 1000)
            this.waiting = false
        }

        player.match = this
        console.log(`Player ${player.id} joined.`)

        this.players.forEach(p => {
            p.socket.emit('playerJoined', player.id)
            p.socket.emit('gameState', this.serialize())
        })
    }

    leave(player: Player) {
        if (this.startCountdown) clearTimeout(this.startCountdown)
        this.players.splice(this.players.indexOf(player), 1)
        this.waiting = true

        this.players.forEach(p => {
            p.socket.emit('playerLeft', player.id)
            p.socket.emit('gameState', this.serialize())
        })

        console.log(`Player ${player.id} left.`)
    }

    beginStateLoop() {
        console.log(`Beginning state loop`)

        // Send the game-state every so many ms
        this.gameStateInterval = setInterval(() => {
            this.update()

            for (let player of this.players) {
                if (player.active) player.socket.emit('gameState', this.serialize())
            }

        }, Config.relayMs)
    }

    update() {
        this.tick++

        // Do stuff ig
        for (let player of this.players) {
            if (player.active) player.update()
        }

        for (let bullet of this.bullets) {
            bullet.update()
        }
    }

    start() {
        this.players.forEach(p => {
            p.inGame = true
            p.socket.emit('started')

            //! Eventually change these to use some sort of find spawn location function
            p.x = 0
            p.y = 0

            //! Change this to make it so players choose their own ops
            p.operator = new Guy()
            p.operator.setProperties(p)
            p.selectedWeapon = p.primary
            p.primary?.beginRack()
        })

        this.beginStateLoop()
    }

    serialize(): GameState {
        return {
            waiting: this.waiting,
            players: this.players.map(p => p.serialize()),
            team1: this.team1.map(p => p.serialize()),
            team2: this.team2.map(p => p.serialize()),
            bullets: this.bullets.map(b => b.serialize())
        }
    }
}

export function findMatch(mode: number): Match {
    // Find a match that isn't full and is the right kind and is still waiting to start
    let foo = matches.find(m => m.mode == mode && m.waiting && m.players.length < m.mode * 2)

    if (!foo) foo = new Match(mode) // Make a new match if none found

    console.log(`Found match.`)
    return foo
}

export interface GameState {
    waiting: boolean
    players: SerializedPlayer[]
    team1: SerializedPlayer[]
    team2: SerializedPlayer[]
    bullets: SerializedBullet[]
}