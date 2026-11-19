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
            magSize: 0,
            fullAuto: false,
            bulletCount: 1,
            reloadTime: 2 * 1000,
            emptyReloadTime: 2 * 1000
        })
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

}