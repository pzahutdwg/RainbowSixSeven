import Bullet from "./bullet.js"
import Player from "./player.js"
import SerializedGun from "../shared/serializedGun.js"
import { GunInfo } from "../shared/info.js"
import PhysicsObject from "./physicsObject.js"

export default class Gun {
    name: string
    type: string

    magSize: number
    bulletsInMag: number

    closeDamage: number
    farDamage: number
    maximumEffectiveRange: number
    damageVariation: number
    destruction: number

    bulletCount: number
    bulletVelocity: number
    bulletSpread: number
    bulletInChamber: boolean = true

    maxAmmo: number
    constantMaxAmmo: number

    shootCooldown: number
    fireTimeout: NodeJS.Timeout | null = null
    onCooldown: boolean = false

    reloadTime: number
    emptyReloadTime: number
    reloadingTimeout: NodeJS.Timeout | null = null
    reloading: boolean = false

    rackTime: number
    rackingTimeout: NodeJS.Timeout | null = null
    racking: boolean = false

    fullAuto: boolean

    constructor(
        info: GunInfo

    ) { // Constructor too big and looks ugly now :(
        this.name = info.name
        this.type = info.type
        this.magSize = info.magSize
        this.bulletsInMag = info.magSize
        this.bulletCount = info.bulletCount // Amount of bullets the gun shoots at once
        this.bulletSpread = info.spread // degrees
        this.closeDamage = info.closeDamage
        this.farDamage = info.farDamage
        this.maximumEffectiveRange = info.maximumEffectiveRange
        this.damageVariation = 5 //! Change later maybe?
        this.bulletVelocity = 500
        this.shootCooldown = 60000 / info.fireRate// rpm to ms delay
        this.fullAuto = info.fullAuto
        this.reloadTime = info.reloadTime * 1000 // ms
        this.emptyReloadTime = info.emptyReloadTime * 1000 // ms
        this.rackTime = 400
        this.destruction = 1
        this.maxAmmo = info.maxAmmo
        this.constantMaxAmmo = info.maxAmmo

        switch (info.destruction) {
            case 'Medium':
                this.destruction = 7
                break
            case 'High':
                this.destruction = 20
                break
        }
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
                this.closeDamage,
                this.farDamage,
                this.maximumEffectiveRange,
                from,
                this
            )
        }

        let randomDir = from.aimDir + ((Math.random() * 20 - 10) * (Math.PI / 180) + Math.PI / 2)
        let randomVel = Math.random() * 10 + 10

        let shell = new PhysicsObject(from.x!, from.y!, from.z!, randomDir, randomVel, from.match!)
        if (this.type === 'Shotgun') shell.type = 'shotgun shell'
        else shell.type = 'shell'
        shell.rotationSpeed = (Math.random() * 0.3 + 0.1) * (Math.random() < 0.5 ? -1 : 1)

        this.fireTimeout = setTimeout(() => { this.onCooldown = false }, this.shootCooldown)
    }

    fillAmmo() {
        this.quitReload()
        this.bulletsInMag = this.magSize
        this.maxAmmo = this.constantMaxAmmo
        this.bulletInChamber = false
    }

    beginReload(continueShotgunReload = false) {
        if (this.reloading || (this.bulletsInMag >= this.magSize && !this.bulletInChamber)) return
        if (this.maxAmmo <= 0) return
        if (this.racking) return

        this.reloading = true

        if (this.type !== 'Shotgun') {
            const bulletsToReload = Math.min(this.magSize - this.bulletsInMag, this.maxAmmo)
            this.bulletsInMag += bulletsToReload
            this.maxAmmo -= bulletsToReload
        }

        if (!continueShotgunReload && this.type !== 'Shotgun') {
            this.bulletsInMag = this.bulletInChamber ? 1 : 0
        }

        this.reloadingTimeout = setTimeout(() => {
            this.reloading = false
            if (this.type === 'Shotgun') {
                if (this.maxAmmo <= 0) return
                this.bulletsInMag++
                if (!this.bulletInChamber) this.beginRack(true)
                if (this.bulletsInMag < this.magSize || (this.bulletInChamber && (this.bulletsInMag < this.magSize + 1))) {
                    this.beginReload(true)
                    return
                }
            } else {
                const bulletsToReload = Math.min(this.magSize - this.bulletsInMag, this.maxAmmo)
                this.bulletsInMag += bulletsToReload
            }

            if (!this.bulletInChamber) this.beginRack()
        }, this.reloadTime)
    }

    quitReload() {
        clearTimeout(this.reloadingTimeout!)
        this.reloading = false
    }

    beginRack(continueAfter: boolean = false) {
        if (this.racking) return

        this.racking = true

        this.rackingTimeout = setTimeout(() => {
            this.racking = false
            if (this.bulletInChamber) this.bulletsInMag
            this.bulletInChamber = true

            if (continueAfter) this.beginReload(true)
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
            rackTime: this.rackTime,
            maxAmmo: this.maxAmmo
        }
    }
}