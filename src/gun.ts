import Bullet from "./bullet.js"
import Player from "./player.js"

export default class Gun {
    name: string

    magSize: number
    bulletsInMag: number

    damage: number
    damageVariation: number

    bulletCount: number
    bulletVelocity: number
    bulletSpread: number
    bulletInChamber: boolean = false

    shootCooldown: number
    fireTimeout: NodeJS.Timeout | null = null
    onCooldown: boolean = false

    reloadTime: number
    reloadingTimeout: NodeJS.Timeout | null = null
    reloading: boolean = false

    fullAuto: boolean

    constructor(
        name: string,
        magSize: number,
        bulletCount: number,
        bulletSpread: number,
        damage: number,
        damageVariation: number,
        bulletVelocity: number,
        shootCooldown: number,
        fullAuto: boolean,
        reloadTime: number
    ) { // Constructor too big and looks ugly now :(
        this.name = name
        this.magSize = magSize
        this.bulletsInMag = magSize
        this.bulletCount = bulletCount // Amount of bullets the gun shoots at once and counts as one bullet
        this.bulletSpread = bulletSpread // degrees
        this.damage = damage
        this.damageVariation = damageVariation
        this.bulletVelocity = bulletVelocity
        this.shootCooldown = shootCooldown // ms
        this.fullAuto = fullAuto
        this.reloadTime = reloadTime // ms
    }

    fire(from: Player) {
        if (this.onCooldown || this.reloading || (this.bulletsInMag <= 0 && !this.bulletInChamber)) return

        this.onCooldown = true
        this.bulletsInMag--

        let foo = new Bullet(from.x!, from.y!, from.aimDir, this.bulletVelocity, this.damage, from)

        this.fireTimeout = setTimeout(() => { this.onCooldown = false }, this.shootCooldown)
    }

    beginReload() {
        if (this.reloading) return

        this.reloading = true
        let extraBullet = !!this.bulletsInMag // Keep chambered bullet if reloading on a non-empty mag

        this.reloadingTimeout = setTimeout(() => {
            this.reloading = false
            this.bulletsInMag = this.magSize
            if (extraBullet) this.bulletsInMag++
        }, this.reloadTime)
    }

    serialize(): SerializedGun {
        return {
            name: this.name,
            magSize: this.magSize,
            bulletsInMag: this.bulletsInMag,
            fullAuto: this.fullAuto,
            reloading: this.reloading,
            reloadTime: this.reloadTime
        }
    }
}

export interface SerializedGun {
    name: string
    magSize: number
    bulletsInMag: number
    fullAuto: boolean
    reloading: boolean
    reloadTime: number
}

export class Rifle extends Gun {
    constructor() { super('Rifle', 30, 1, 0, 35, 0, 100, 100, true, 1000) }
}

export class Pistol extends Gun {
    constructor() { super('Pistol', 10, 1, 1, 25, 0, 50, 100, false, 1000) }
}