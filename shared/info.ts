export interface MapInfo {
    name: string
    spawns: string[]
    sites: string[]
}

export interface OperatorInfo {
    name: string
    origin: string
    specialties: string[]
    difficulty: number
    speed: number
    health: number
    utility: UtilityInfo
    primaries: GunInfo[]
    secondaries: GunInfo[]
    gadgets: GadgetInfo[]
}

export interface GunInfo {
    name: string
    damage: number
    destruction: string
    spread: number
    fireRate: string
}

export interface UtilityInfo {
    name: string
    description: string
}

export interface GadgetInfo {
    name: string
    description: string
}