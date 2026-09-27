import { availableOperators, GadgetInfo, GunInfo, OperatorInfo } from "../shared/info.js"
import Gun from "./gun.js"
import Player from "./player.js"

export class Operator {
    info: OperatorInfo
    name: string
    primary: Gun
    secondary: Gun
    health: number
    maxHealth: number

    constructor(info: OperatorInfo) { //! Add gadgets and stuff later
        this.info = info
        this.name = info.name
        this.primary = new Gun(info.primaries[0]!)
        this.secondary = new Gun(info.secondaries[0]!)

        let health = 100
        if (info.health == 2) { health = 110 }
        else if (info.health == 3) { health = 125 }

        this.health = health
        this.maxHealth = health
    }

    setProperties(player: Player) {
        for (let prop in this) {
            if (prop == 'info') continue
            (player as any)[prop] = this[prop as keyof this]
        }
    }
}

export function assignOperatorByName(side: string, name: string | null): Operator {
    if (!name) return new Operator(availableOperators.find(op => (side == 'team1' && op.side == 'Attack') || (side == 'team2' && op.side == 'Defense'))!)
    let o = availableOperators.find(o => o.name == name)

    return o ? new Operator(o) : new Operator(availableOperators.find(op => (side == 'team1' && op.side == 'Attack') || (side == 'team2' && op.side == 'Defense'))!)
}