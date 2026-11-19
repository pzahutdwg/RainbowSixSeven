export default class Gun {
    name: string
    magSize: number
    bulletsInMag: number
    bulletInChamber: boolean
    fullAuto: boolean
    reloading: boolean
    reloadTime: number
    racking: boolean
    rackTime: number
    image: HTMLImageElement
    maxAmmo: number

    constructor(
        name: string,
        magSize: number,
        bulletsInMag: number,
        bulletInChamber: boolean,
        fullAuto: boolean,
        reloading: boolean,
        reloadTime: number,
        racking: boolean,
        rackTime: number,
        maxAmmo: number
    ) {
        this.name = name
        this.image = new Image()
        this.image.src = `./img/guns/${this.name.toLowerCase().replace(/\s/g, "_")}.png`

        this.magSize = magSize
        this.bulletsInMag = bulletsInMag
        this.bulletInChamber = bulletInChamber
        this.fullAuto = fullAuto
        this.reloading = reloading
        this.reloadTime = reloadTime
        this.racking = racking
        this.rackTime = rackTime
        this.maxAmmo = maxAmmo
    }
}