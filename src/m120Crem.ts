import BreachingRound from "./breachingRound.js";
import Bullet from "./bullet.js";
import Gun from "./gun.js";
import PhysicsObject from "./physicsObject.js";
import Player from "./player.js";

export default class M120_CREM extends Gun {
    detonateTime: number = 2 * 1000

    constructor() {
        super({
            name: 'M120 CREM',
            closeDamage: 50,
            farDamage: 50,
            maximumEffectiveRange: 99999999, // Meters
            destruction: 'None',
            spread: 0,
            fireRate: 9999999, // RPM
            type: 'Special',
            magSize: 1,
            fullAuto: false,
            bulletCount: 1,
            reloadTime: 2,
            emptyReloadTime: 2,
            maxAmmo: 2
        })

        this.beginRack()
    }

    fire(from: Player) {
        if (!from.leftMouseReset) return
        if (this.onCooldown || this.bulletsInMag <= 0 || this.racking) return
        if (this.reloading && !this.bulletInChamber) return
        if (!this.bulletInChamber) return this.beginRack()
        if (this.reloading && this.bulletInChamber) this.quitReload()
        if (this.maxAmmo <= 0) return

        this.maxAmmo--

        this.onCooldown = true
        this.bulletsInMag--
        this.bulletInChamber = this.bulletsInMag > 0 ? true : false

        new BreachingRound(from.x!, from.y!, 20, from.z!, from.aimDir, 200, from.match!)

        this.fireTimeout = setTimeout(() => { this.onCooldown = false }, this.shootCooldown)
    }

}