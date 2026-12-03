/*
::::::::::: :::   ::: :::::::::  :::::::::: ::::::::
    :+:     :+:   :+: :+:    :+: :+:       :+:    :+:
    +:+      +:+ +:+  +:+    +:+ +:+       +:+
    +#+       +#++:   +#++:++#+  +#++:++#  +#++:++#++
    +#+        +#+    +#+        +#+              +#+
    #+#        #+#    #+#        #+#       #+#    #+#
    ###        ###    ###        ########## ########
*/

export interface MapInfo {
    name: string
    spawns: string[]
    sites: string[]
}

export interface OperatorInfo {
    name: string
    side: string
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
    closeDamage: number
    farDamage: number
    maximumEffectiveRange: number // Meters
    destruction: string
    spread: number
    fireRate: number // RPM
    type: string
    magSize: number
    fullAuto: boolean
    bulletCount: number
    reloadTime: number
    emptyReloadTime: number
}

export interface UtilityInfo {
    name: string
    description: string
}

export interface GadgetInfo {
    name: string
    description: string
}

/*
    :::     :::::::::   ::::::::
  :+: :+:   :+:    :+: :+:    :+:
 +:+   +:+  +:+    +:+ +:+
+#++:++#++: +#++:++#:  +#++:++#++
+#+     +#+ +#+    +#+        +#+
#+#     #+# #+#    #+# #+#    #+#
###     ### ###    ###  ########
*/

const g36c_info: GunInfo = {
    name: 'G36C',
    closeDamage: 38,
    farDamage: 38,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 2,
    fireRate: 780,
    type: 'Assault Rifle',
    magSize: 30,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.4,
    emptyReloadTime: 3.3
}

const r4c_info: GunInfo = {
    name: 'R4-C',
    closeDamage: 39,
    farDamage: 39,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 2,
    fireRate: 860,
    type: 'Assault Rifle',
    magSize: 25,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.7,
    emptyReloadTime: 3.4
}

const v308_info: GunInfo = {
    name: 'V308',
    closeDamage: 44,
    farDamage: 26,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 2,
    fireRate: 700,
    type: 'Assault Rifle',
    magSize: 50,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.6,
    emptyReloadTime: 3.3
}

const FourOneSeven_info: GunInfo = {
    name: '417',
    closeDamage: 69,
    farDamage: 48,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 2,
    fireRate: 450,
    type: 'Assault Rifle',
    magSize: 20,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 2.6,
    emptyReloadTime: 3.3
}

const ak12_info: GunInfo = {
    name: 'AK-12',
    closeDamage: 40,
    farDamage: 24,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 2,
    fireRate: 850,
    type: 'Assault Rifle',
    magSize: 30,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 2.6,
    emptyReloadTime: 3.4
}

/*
 ::::::::  :::    :::  :::::::: ::::::::::: ::::::::  :::    ::: ::::    :::  ::::::::
:+:    :+: :+:    :+: :+:    :+:    :+:    :+:    :+: :+:    :+: :+:+:   :+: :+:    :+:
+:+        +:+    +:+ +:+    +:+    +:+    +:+        +:+    +:+ :+:+:+  +:+ +:+
+#++:++#++ +#++:++#++ +#+    +:+    +#+    :#:        +#+    +:+ +#+ +:+ +#+ +#++:++#++
       +#+ +#+    +#+ +#+    +#+    +#+    +#+   +#+# +#+    +#+ +#+  +#+#+#        +#+
#+#    #+# #+#    #+# #+#    #+#    #+#    #+#    #+# #+#    #+# #+#   #+#+# #+#    #+#
 ########  ###    ###  ########     ###     ########   ########  ###    ####  ########
*/

const m500_info: GunInfo = {
    name: 'M590A1',
    closeDamage: 48,
    farDamage: 21,
    maximumEffectiveRange: 5,
    destruction: 'High',
    spread: 45,
    fireRate: 85,
    type: 'Shotgun',
    magSize: 6,
    fullAuto: false,
    bulletCount: 8,
    reloadTime: 1,
    emptyReloadTime: 1
}

const sgcqb_info: GunInfo = {
    name: 'SG-CQB',
    closeDamage: 44,
    farDamage: 19,
    maximumEffectiveRange: 5,
    destruction: 'High',
    spread: 45,
    fireRate: 85,
    type: 'Shotgun',
    magSize: 6,
    fullAuto: false,
    bulletCount: 8,
    reloadTime: 1,
    emptyReloadTime: 1
}

/*
 ::::::::  ::::    ::::   ::::::::   ::::::::
:+:    :+: +:+:+: :+:+:+ :+:    :+: :+:    :+:
+:+        +:+ +:+:+ +:+ +:+        +:+
+#++:++#++ +#+  +:+  +#+ :#:        +#++:++#++
       +#+ +#+       +#+ +#+   +#+#        +#+
#+#    #+# #+#       #+# #+#    #+# #+#    #+#
 ########  ###       ###  ########   ########
*/

const fmg9_info: GunInfo = {
    name: 'FMG-9',
    closeDamage: 34,
    farDamage: 34,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 25,
    fireRate: 800,
    type: 'Submachine Gun',
    magSize: 30,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.2,
    emptyReloadTime: 3
}

const smg11_info: GunInfo = {
    name: 'SMG-11',
    closeDamage: 32,
    farDamage: 32,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 25,
    fireRate: 1570,
    type: 'Machine Pistol',
    magSize: 16,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.2,
    emptyReloadTime: 3
}

/*
::::::::: ::::::::::: :::::::: ::::::::::: ::::::::  :::        ::::::::
:+:    :+:    :+:    :+:    :+:    :+:    :+:    :+: :+:       :+:    :+:
+:+    +:+    +:+    +:+           +:+    +:+    +:+ +:+       +:+
+#++:++#+     +#+    +#++:++#++    +#+    +#+    +:+ +#+       +#++:++#++
+#+           +#+           +#+    +#+    +#+    +#+ +#+              +#+
#+#           #+#    #+#    #+#    #+#    #+#    #+# #+#       #+#    #+#
###       ########### ########     ###     ########  ########## ########
*/

const fiveSeven_info: GunInfo = {
    name: '5.7 USG',
    closeDamage: 42,
    farDamage: 42,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 20,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.9,
    emptyReloadTime: 2.4
}

const m45Meusoc_info: GunInfo = {
    name: 'M45 MEUSOC',
    closeDamage: 58,
    farDamage: 58,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 7,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.6,
    emptyReloadTime: 1.9
}

const p226_info: GunInfo = {
    name: 'P226 Mk 25',
    closeDamage: 50,
    farDamage: 50,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 15,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.8,
    emptyReloadTime: 2.1
}

const p9_info: GunInfo = {
    name: 'P9',
    closeDamage: 45,
    farDamage: 45,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 16,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.8,
    emptyReloadTime: 2.1
}

const lfp586_info: GunInfo = {
    name: 'P9',
    closeDamage: 45,
    farDamage: 45,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 16,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.8,
    emptyReloadTime: 2.1
}

const pmm_info: GunInfo = {
    name: 'PMM',
    closeDamage: 63,
    farDamage: 29,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 8,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.4,
    emptyReloadTime: 1.9
}

const gsh18_info: GunInfo = {
    name: 'GSh-18',
    closeDamage: 44,
    farDamage: 24,
    maximumEffectiveRange: 200,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 18,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 2.1,
    emptyReloadTime: 2.3
}

/*
 ::::::::      :::     :::::::::   ::::::::  :::::::::: ::::::::::: ::::::::
:+:    :+:   :+: :+:   :+:    :+: :+:    :+: :+:            :+:    :+:    :+:
+:+         +:+   +:+  +:+    +:+ +:+        +:+            +:+    +:+
:#:        +#++:++#++: +#+    +:+ :#:        +#++:++#       +#+    +#++:++#++
+#+   +#+# +#+     +#+ +#+    +#+ +#+   +#+# +#+            +#+           +#+
#+#    #+# #+#     #+# #+#    #+# #+#    #+# #+#            #+#    #+#    #+#
 ########  ###     ### #########   ########  ##########     ###     ########
*/

const claymore_info: GadgetInfo = {
    name: 'Claymore',
    description: 'Anti-personnel mine.'
}

const breachCharge_info: GadgetInfo = {
    name: 'Breach Charge',
    description: 'Deployable charge capable of blowing up walls and barricades.'
}

const barbedWire_info: GadgetInfo = {
    name: 'Barbed Wire',
    description: 'Razor wire that slows down attackers.'
}

const proximityAlarm_info: GadgetInfo = {
    name: 'Proximity Alarm',
    description: 'Emits an alarm once an enemy enters its 3 meter radius, alerting Defenders to their general location.'
}

const deployableShield_info: GadgetInfo = {
    name: 'Deployable Shield',
    description: 'Deployable crouch-height cover that blocks all weapon damage.'
}
/*
 ::::::::  :::::::::   ::::::::
:+:    :+: :+:    :+: :+:    :+:
+:+    +:+ +:+    +:+ +:+
+#+    +:+ +#++:++#+  +#++:++#++
+#+    +#+ +#+               +#+
#+#    #+# #+#        #+#    #+#
 ########  ###         ########
*/

const blowUpGirl_info: OperatorInfo = {
    name: 'Blow-up Girl',
    side: 'Attack',
    origin: 'SWAT',
    specialties: ['Front Line', 'Breach'],
    difficulty: 2,
    speed: 3,
    health: 1,
    utility: {
        name: 'M120 CREM',
        description: 'Fires an explosive Breach Round that burrows into a surface and automatically detonates.'
    },
    primaries: [g36c_info, r4c_info],
    secondaries: [fiveSeven_info, m45Meusoc_info],
    gadgets: [claymore_info, breachCharge_info]
}

const aphlaLion_info: OperatorInfo = {
    name: 'Alpha Lion',
    side: 'Attack',
    origin: 'CBRN',
    specialties: ['Intel', 'Map Control'],
    difficulty: 2,
    speed: 2,
    health: 2,
    utility: {
        name: 'EE-ONE-D',
        description: 'Aerial drone that pings defenders moving during its duration.'
    },
    primaries: [v308_info, FourOneSeven_info, sgcqb_info],
    secondaries: [p9_info, lfp586_info],
    gadgets: [claymore_info, breachCharge_info] //add flash and frag instead of breach charge
}

const fuze_info: OperatorInfo = {
    name: 'Fuze Man',
    side: 'Attack',
    origin: 'SWAT',
    specialties: ['Anti-Gadget', 'Area Denial'],
    difficulty: 2,
    speed: 1,
    health: 3,
    utility: {
        name: 'Cluster Charge',
        description: 'Device that mounts into a surface and fires 5 mini frag grenades into the adjacent room.'
    },
    primaries: [ak12_info], //maybe shield and 6p41 is a machine gun do later
    secondaries: [pmm_info, gsh18_info],
    gadgets: [claymore_info, breachCharge_info] //breach, hard breach, smoke
}

//not done defenders
const tachanka_info: OperatorInfo = {
    name: 'Tachanka el Chonka',
    side: 'Defense',
    origin: 'Spentsnaz', //some russian unit
    specialties: ['Area Denial', 'Anchor'],
    difficulty: 2,
    speed: 1,
    health: 3,
    utility: {
        name: 'Shumikha Launcher',
        description: 'Deploys a grenade launcher that fires up to 5 grenades that can bounce off surfaces and set the area ablaze.'
    },
    primaries: [m500_info, fmg9_info], //dp27 and 9x19vsn
    secondaries: [p226_info, smg11_info], //both of fuzes and bearing 9
    gadgets: [barbedWire_info, proximityAlarm_info, deployableShield_info] //this is done
}

const thorn_info: OperatorInfo = {
    name: 'Woman',
    side: 'Defense',
    origin: '',
    specialties: ['Area Denial', 'Support', 'Anchor'],
    difficulty: 2,
    speed: 2,
    health: 2,
    utility: {
        name: 'Compound Z8',
        description: 'Sets remote detonated toxic gas charges.'
    },
    primaries: [m500_info, fmg9_info],
    secondaries: [p226_info, smg11_info],
    gadgets: [barbedWire_info, proximityAlarm_info, deployableShield_info]
}

const smoker_info: OperatorInfo = {
    name: 'Smoker',
    side: 'Defense',
    origin: 'Nighthaven',
    specialties: ['Area Denial', 'Support', 'Anchor'],
    difficulty: 2,
    speed: 2,
    health: 2,
    utility: {
        name: 'Compound Z8',
        description: 'Sets remote detonated toxic gas charges.'
    },
    primaries: [m500_info, fmg9_info],
    secondaries: [p226_info, smg11_info],
    gadgets: [barbedWire_info, proximityAlarm_info, deployableShield_info]
}

//! Available Operators
export const availableOperators: OperatorInfo[] = [
    blowUpGirl_info,
    smoker_info
]