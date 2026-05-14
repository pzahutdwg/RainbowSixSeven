import Bullet from "./bullet.js"
import Player from "./player.js"

export default class Gun {
    name: string
    magSize: number
    bulletCount: number
    bulletSpread: number
    damage: number
    damageVariation: number
    bulletVelocity: number
    shootCooldown: number
    fireTimeout: NodeJS.Timeout | null = null
    onCooldown: boolean = false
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
        fullAuto: boolean
    ) { // Constructor too big and looks ugly now :(
        this.name = name
        this.magSize = magSize
        this.bulletCount = bulletCount // Amount of bullets the gun shoots at once and counts as one bullet
        this.bulletSpread = bulletSpread // degrees
        this.damage = damage
        this.damageVariation = damageVariation
        this.bulletVelocity = bulletVelocity
        this.shootCooldown = shootCooldown // ms
        this.fullAuto = fullAuto
    }

    fire(from: Player) {
        if (this.onCooldown) return

        this.onCooldown = true

        let foo = new Bullet(from.x!, from.y!, from.aimDir, this.bulletVelocity, this.damage, from)

        this.fireTimeout = setTimeout(() => { this.onCooldown = false }, this.shootCooldown)
    }
}

export class Rifle extends Gun {
    constructor() { super('Rifle', 30, 1, 0, 35, 0, 100, 100, true) }
}

export class Pistol extends Gun {
    constructor() { super('Pistol', 10, 1, 1, 25, 0, 50, 100, false) }
}