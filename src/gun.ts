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

    constructor(
        name: string,
        magSize: number,
        bulletCount: number,
        bulletSpread: number,
        damage: number,
        damageVariation: number,
        bulletVelocity: number,
        shootCooldown: number
    ) { // Constructor too big and looks ugly now :(
        this.name = name
        this.magSize = magSize
        this.bulletCount = bulletCount // Amount of bullets the gun shoots at once and counts as one bullet
        this.bulletSpread = bulletSpread // degrees
        this.damage = damage
        this.damageVariation = damageVariation
        this.bulletVelocity = bulletVelocity
        this.shootCooldown = shootCooldown // ms
    }

    fire(from: Player) {
        return new Bullet(from.x!, from.y!, 0, this.bulletVelocity, from)
    }
}

export const Rifle = new Gun('Rifle', 30, 1, 0, 45, 0, 10, 250)