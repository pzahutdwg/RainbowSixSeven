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

    rackTime: number
    rackingTimeout: NodeJS.Timeout | null = null
    racking: boolean = false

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
        reloadTime: number,
        rackTime: number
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
        this.rackTime = rackTime
    }

    fire(from: Player) {
        if (this.onCooldown || this.bulletsInMag <= 0 || this.racking) return
        if (this.reloading && !this.bulletInChamber) return
        if (!this.bulletInChamber) return this.beginRack()
        if (this.reloading && this.bulletInChamber) this.quitReload()

        this.onCooldown = true
        this.bulletsInMag--
        this.bulletInChamber = this.bulletsInMag > 0 ? true : false

        for (let i = 0; i < this.bulletCount; i++) {
            new Bullet(
                from.x!,
                from.y!,
                from.aimDir + ((Math.random() - 0.5) * this.bulletSpread * (Math.PI / 180)),
                this.bulletVelocity,
                this.damage,
                from
            )
        }

        this.fireTimeout = setTimeout(() => { this.onCooldown = false }, this.shootCooldown)
    }

    beginReload() {
        if (this.reloading || (this.bulletsInMag >= this.magSize && !this.bulletInChamber)) return

        this.reloading = true
        let extraBullet = this.bulletInChamber
        this.bulletsInMag = this.bulletInChamber ? 1 : 0

        this.reloadingTimeout = setTimeout(() => {
            this.reloading = false
            this.bulletsInMag = this.magSize
            if (extraBullet) this.bulletsInMag++
            else this.beginRack()
        }, this.reloadTime)
    }

    quitReload() {
        clearTimeout(this.reloadingTimeout!)
        this.reloading = false
    }

    beginRack() {
        if (this.racking) return

        this.racking = true

        this.rackingTimeout = setTimeout(() => {
            this.racking = false
            if (this.bulletInChamber) this.magSize--
            this.bulletInChamber = true
        }, this.rackTime)
    }

    serialize(): SerializedGun {
        return {
            name: this.name,
            magSize: this.magSize,
            bulletsInMag: this.bulletsInMag,
            bulletInChamber: this.bulletInChamber,
            fullAuto: this.fullAuto,
            reloading: this.reloading,
            reloadTime: this.reloadTime,
            racking: this.racking,
            rackTime: this.rackTime
        }
    }
}

export interface SerializedGun {
    name: string
    magSize: number
    bulletsInMag: number
    bulletInChamber: boolean
    fullAuto: boolean
    reloading: boolean
    reloadTime: number
    racking: boolean
    rackTime: number
}

/*
name: string
magSize: number
bulletCount: number
bulletSpread: number
damage: number
damageVariation: number
bulletVelocity: number
shootCooldown: number
fullAuto: boolean
reloadTime: number
rackTime: number
*/

export class Rifle extends Gun {
    constructor() { super('Rifle', 30, 1, 10, 35, 0, 100, 100, true, 1000, 500) }
}

export class Pistol extends Gun {
    constructor() { super('Pistol', 10, 1, 5, 25, 0, 50, 100, false, 1000, 250) }
}

export class Shotgun extends Gun {
    constructor() { super('Shotgun', 8, 10, 20, 10, 0, 100, 300, false, 3000, 750) }
}

export class Raygun extends Gun {
    constructor() { super('Raygun', 1000, 1, 0, 1, 0, 100, 0, true, 5000, 750) }
}

export class Sniper extends Gun {
    constructor() {
        super(
            'Sniper',
            15,
            1,
            0,
            150,
            0,
            300,
            1000,
            false,
            1500,
            500
        )
    }
}