import { availableOperators, GadgetInfo, GunInfo, OperatorInfo, skeletonKey_info } from "../shared/info.js"
import Gun from "./gun.js"
import M120_CREM from "./m120Crem.js"
import Player from "./player.js"

export class Operator {
    info: OperatorInfo
    name: string
    primary: Gun
    gadget: any
    secondary: Gun
    health: number
    maxHealth: number
    gadgetCount: number
    utilCount: number

    constructor(info: OperatorInfo) { //! Add gadgets and stuff later
        this.info = info
        this.name = info.name
        this.primary = new Gun(info.primaries[0]!)
        this.secondary = new Gun(info.secondaries[0]!)
        this.gadget = info.gadgets[0]?.gadget ?? { name: '', description: '' }
        this.gadgetCount = info.gadgets[0]?.amount || 0
        this.utilCount = info.utility.amount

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

        if (this.info.utility.name === 'M120 CREM') {
            player.utilGun = new M120_CREM()
        } else if (this.info.utility.name === 'Skeleton Key') [
            player.utilGun = new Gun(skeletonKey_info)
        ]
    }

    choosePrimary(gun: string | null) {
        if (this.info.primaries.some(p => p.name === gun)) {
            this.primary = new Gun(this.info.primaries.find(g => g.name === gun)!)
        }
    }

    chooseSecondary(gun: string | null) {
        if
            (this.info.secondaries.some(p => p.name === gun)) {
            this.secondary = new Gun(this.info.secondaries.find(g => g.name === gun)!)
        }
    }

    chooseGadget(gadget: string | null) {
        if (this.info.gadgets.some(g => g.gadget.name === gadget)) {
            this.gadget = this.info.gadgets.find(g => g.gadget.name === gadget)!.gadget
            this
        }
    }
}


export function assignOperatorByName(side: string, gamemode: string, name: string | null): Operator {
    if (!name) return new Operator(availableOperators.find(op => (side == 'team1' && op.side == 'Attack') || (side == 'team2' && op.side == 'Defense'))!)
    let o = availableOperators.find(o => o.name == name && (gamemode === 'FFA' || (side == 'team1' && o.side == 'Attack') || (side == 'team2' && o.side == 'Defense')))

    return o ? new Operator(o) : new Operator(availableOperators.find(op => (side == 'team1' && op.side == 'Attack') || (side == 'team2' && op.side == 'Defense'))!)
}