import Gun, { Pistol, Raygun, Rifle, Shotgun, SMG, Sniper } from "./gun.js"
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
    constructor() { super('Guy', new Rifle(), new Pistol(), 100) }
}

export class OtherGuy extends Operator {
    constructor() { super('OtherGuy', new Shotgun(), new SMG(), 100) }
}

export class SniperGuy extends Operator {
    constructor() { super('SniperGuy', new Sniper(), new SMG(), 100) }
}

export const operatorOptions = [Guy, OtherGuy, SniperGuy]

export function assignOperatorByName(name: string): Operator {
    let o = operatorOptions.find(o => o.name == name)

    return o ? new o : new Guy
}