import Gun, { Pistol, Raygun, Rifle, Shotgun, Sniper } from "./gun.js"
import Player from "./player.js"

export class Operator {
    name: string
    primary: Gun
    secondary: Gun
    health: number
    maxHealth: number
    constructor(name: string, primary: Gun, secondary: Gun, health: number) { //! Add gadgets and stuff later
        this.name = name
        this.primary = primary
        this.secondary = secondary
        this.health = health
        this.maxHealth = health
    }

    setProperties(player: Player) {
        for (let prop in this) {
            (player as any)[prop] = this[prop as keyof this]
        }
    }
}

export class Guy extends Operator {
    constructor() { super('Guy', new Sniper(), new Pistol(), 100) }
}