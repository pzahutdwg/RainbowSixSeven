import SerializedGun from "./serializedGun.js"

export default interface SerializedPlayer {
    hasDefuser: boolean
    canDefuse: boolean
    x: number
    y: number
    z: number
    activeCam: number | null
    viewingX: number | null
    viewingY: number | null
    viewingZ: number | null
    id: number
    username: string
    team: string
    health: number
    dead: boolean
    maxHealth: number
    primary: SerializedGun | undefined
    secondary: SerializedGun | undefined
    selectedWeapon: SerializedGun | undefined
    kills: number
    deaths: number
    flashBanged: number
}