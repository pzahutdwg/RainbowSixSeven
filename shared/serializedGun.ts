export default interface SerializedGun {
    name: string
    magSize: number
    bulletsInMag: number
    bulletInChamber: boolean
    fullAuto: boolean
    reloading: boolean
    reloadTime: number
    racking: boolean
    rackTime: number
    maxAmmo: number
}