import Bullet from "./bullet.js"
import Player from "./player.js"
import SerializedGun from "../shared/serializedGun.js"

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

    zeroPoint: number
    dropOff: number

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
        rackTime: number,
        zeroPoint: number,
        dropOff: number,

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
        this.zeroPoint = zeroPoint
        this.dropOff = dropOff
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
                from.z!,
                from.aimDir + ((Math.random() - 0.5) * this.bulletSpread * (Math.PI / 180)),
                this.bulletVelocity,
                this.damage,
                from,
                this
            )
        }

        this.fireTimeout = setTimeout(() => { this.onCooldown = false }, this.shootCooldown)
    }

    fillAmmo() {
        this.quitReload()
        this.bulletsInMag = this.magSize
        this.bulletInChamber = false
    }

    calculateDamage(lifetime: number): number {
        if (lifetime < this.dropOff) return this.damage
        else return this.damage * (1 - ((lifetime - this.dropOff) ** 2) / ((this.zeroPoint - this.dropOff) ** 2)) || 0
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
            if (this.bulletInChamber) this.bulletsInMag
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

/*
 ::::::::  :::    ::: ::::    :::  ::::::::
:+:    :+: :+:    :+: :+:+:   :+: :+:    :+:
+:+        +:+    +:+ :+:+:+  +:+ +:+
:#:        +#+    +:+ +#+ +:+ +#+ +#++:++#++
+#+   +#+# +#+    +#+ +#+  +#+#+#        +#+
#+#    #+# #+#    #+# #+#   #+#+# #+#    #+#
 ########   ########  ###    ####  ########
*/

export class Rifle extends Gun {
    constructor() {
        super(
            'Rifle', // Name
            30,      // Mag Size
            1,       // Bullet Count
            10,      // Bullet Spread
            30,      // Damage
            0,       // Damage Variation
            200,     // Bullet Velocity
            100,      // Shoot Cooldown
            true,    // Full Auto
            1000,    // Reload Time
            500,     // Rack Time
            500,     // Zero point
            50       // Lifetime to begin damage drop-off
        )
    }
}

export class Pistol extends Gun {
    constructor() {
        super(
            'Pistol', // Name
            10,       // Mag Size
            1,        // Bullet Count
            5,        // Bullet Spread
            25,       // Damage
            0,        // Damage Variation
            150,      // Bullet Velocity
            100,      // Shoot Cooldown
            false,    // Full Auto
            1000,     // Reload Time
            250,      // RackTime
            200,      // Zero point
            10        // Lifetime to begin damage drop-off
        )
    }
}

export class Shotgun extends Gun {
    constructor() {
        super(
            'Shotgun', // Name
            8,         // Mag Size
            12,        // Bullet Count
            50,        // Bullet Spread
            10,        // Damage
            0,         // Damage Variation
            200,       // Bullet Velocity
            300,       // Shoot Cooldown
            false,     // Full Auto
            3000,      // Reload Time
            750,       // RackTime
            75,        // Zero point
            0          // Lifetime to begin damage drop-off
        )
    }
}

export class Raygun extends Gun {
    constructor() {
        super(
            'Raygun', // Name
            1000,     // Mag Size
            1,        // Bullet Count
            0,        // Bullet Spread
            1,        // Damage
            0,        // Damage Variation
            100,      // Bullet Velocity
            0,        // Shoot Cooldown
            true,     // Full Auto
            5000,     // Reload Time
            750,      // RackTime
            Infinity, // Zero point
            0         // Lifetime to begin damage drop-off
        )
    }
}

export class Sniper extends Gun {
    constructor() {
        super(
            'Sniper', // Name
            15,       // Mag Size
            1,        // Bullet Count
            0,        // Bullet Spread
            150,      // Damage
            0,        // Damage Variation
            300,      // Bullet Velocity
            1000,     // Shoot Cooldown
            false,    // Full Auto
            1500,     // Reload Time
            500,      // RackTime
            Infinity,       // Zero point
            0         // Lifetime to begin damage drop-off
        )
    }
}

export class SMG extends Gun {
    constructor() {
        super(
            'SMG',    // Name
            24,       // Mag Size
            1,        // Bullet Count
            10,       // Bullet Spread
            4.5,      // Damage
            3,        // Damage Variation
            200,      // Bullet Velocity
            40,       // Shoot Cooldown
            true,     // Full Auto
            700,      // Reload Time
            100,      // RackTime
            65,       // Zero point
            0         // Lifetime to begin damage drop-off
        )
    }
}