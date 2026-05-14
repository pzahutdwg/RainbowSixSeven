export default class Gun {
    name: string
    magSize: number
    bulletsInMag: number
    fullAuto: boolean
    reloading: boolean
    reloadTime: number
    image: HTMLImageElement

    constructor(
        name: string,
        magSize: number,
        bulletsInMag: number,
        fullAuto: boolean,
        reloading: boolean,
        reloadTime: number
    ) {
        this.name = name;
        this.image = new Image()
        this.image.src = `./img/${this.name}.png`

        this.magSize = magSize;
        this.bulletsInMag = bulletsInMag;
        this.fullAuto = fullAuto;
        this.reloading = reloading;
        this.reloadTime = reloadTime;
    }
}