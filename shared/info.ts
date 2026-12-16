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
    gadgets: { gadget: GadgetInfo, amount: number }[]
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
    maxAmmo: number
}

export interface UtilityInfo {
    name: string
    description: string
    amount: number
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
    emptyReloadTime: 3.3,
    maxAmmo: 210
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
    emptyReloadTime: 3.4,
    maxAmmo: 210
}

const c8sfw_info: GunInfo = {
    name: 'C8-SFW',
    closeDamage: 40,
    farDamage: 24,
    maximumEffectiveRange: 25,
    destruction: 'Low',
    spread: 2,
    fireRate: 837,
    type: 'Assault Rifle',
    magSize: 30,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.4,
    emptyReloadTime: 2.9,
    maxAmmo: 210
}

/*
:::        ::::    ::::   ::::::::   ::::::::
:+:        +:+:+: :+:+:+ :+:    :+: :+:    :+:
+:+        +:+ +:+:+ +:+ +:+        +:+
+#+        +#+  +:+  +#+ :#:        +#++:++#++
+#+        +#+       +#+ +#+   +#+#        +#+
#+#        #+#       #+# #+#    #+# #+#    #+#
########## ###       ###  ########   ########
*/

const t95_info: GunInfo = {
    name: 'T-95 LSW',
    closeDamage: 46,
    farDamage: 29,
    maximumEffectiveRange: 30,
    destruction: 'Medium',
    spread: 1,
    fireRate: 650,
    type: 'LMG',
    magSize: 80,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2,
    emptyReloadTime: 3,
    maxAmmo: 160
}

/*
::::    ::::      :::     :::::::::  :::    ::: ::::::::  ::::    ::::      :::     ::::    :::
+:+:+: :+:+:+   :+: :+:   :+:    :+: :+:   :+: :+:    :+: +:+:+: :+:+:+   :+: :+:   :+:+:   :+:
+:+ +:+:+ +:+  +:+   +:+  +:+    +:+ +:+  +:+  +:+        +:+ +:+:+ +:+  +:+   +:+  :+:+:+  +:+
+#+  +:+  +#+ +#++:++#++: +#++:++#:  +#++:++   +#++:++#++ +#+  +:+  +#+ +#++:++#++: +#+ +:+ +#+
+#+       +#+ +#+     +#+ +#+    +#+ +#+  +#+         +#+ +#+       +#+ +#+     +#+ +#+  +#+#+#
#+#       #+# #+#     #+# #+#    #+# #+#   #+# #+#    #+# #+#       #+# #+#     #+# #+#   #+#+#
###       ### ###     ### ###    ### ###    ### ########  ###       ### ###     ### ###    ####
*/

const camrs_info: GunInfo = {
    name: 'CAMRS',
    closeDamage: 69,
    farDamage: 48,
    maximumEffectiveRange: 30,
    destruction: 'Medium',
    spread: 0,
    fireRate: 450,
    type: 'Marksman Rifle',
    magSize: 20,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 2.6,
    emptyReloadTime: 3.4,
    maxAmmo: 140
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
    emptyReloadTime: 1,
    maxAmmo: 29
}

const fo12_info: GunInfo = {
    name: 'FO-12',
    closeDamage: 22,
    farDamage: 9,
    maximumEffectiveRange: 12,
    destruction: 'High',
    spread: 45,
    fireRate: 400,
    type: 'Mag-fed Shotgun',
    magSize: 10,
    fullAuto: false,
    bulletCount: 8,
    reloadTime: 2.34,
    emptyReloadTime: 3.293,
    maxAmmo: 40
}

const six12_info: GunInfo = {
    name: 'SIX12',
    closeDamage: 35,
    farDamage: 24,
    maximumEffectiveRange: 6,
    destruction: 'High',
    spread: 60,
    fireRate: 200,
    type: 'Mag-fed Shotgun',
    magSize: 6,
    fullAuto: false,
    bulletCount: 8,
    reloadTime: 2.608,
    emptyReloadTime: 2.611,
    maxAmmo: 30
}

const spas12_info: GunInfo = {
    name: 'SPAS-12',
    closeDamage: 35,
    farDamage: 27,
    maximumEffectiveRange: 4,
    destruction: 'High',
    spread: 60,
    fireRate: 200,
    type: 'Shotgun',
    magSize: 6,
    fullAuto: false,
    bulletCount: 8,
    reloadTime: 1,
    emptyReloadTime: 1,
    maxAmmo: 29
}

export const skeletonKey_info: GunInfo = {
    name: 'Skeleton Key',
    closeDamage: 60,
    farDamage: 14,
    maximumEffectiveRange: 7,
    destruction: 'High',
    spread: 60,
    fireRate: 220,
    type: 'Mag-fed Shotgun',
    magSize: 6,
    fullAuto: false,
    bulletCount: 8,
    reloadTime: 2.5,
    emptyReloadTime: 3,
    maxAmmo: 30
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
    emptyReloadTime: 3,
    maxAmmo: 150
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
    emptyReloadTime: 3,
    maxAmmo: 80
}

const scorpionEvo_info: GunInfo = {
    name: 'Scorpion EVO 3 A1',
    closeDamage: 23,
    farDamage: 13,
    maximumEffectiveRange: 28,
    destruction: 'Low',
    spread: 15,
    fireRate: 1080,
    type: 'Submachine Gun',
    magSize: 40,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.1,
    emptyReloadTime: 3,
    maxAmmo: 210
}

const mpx_info: GunInfo = {
    name: 'MPX',
    closeDamage: 26,
    farDamage: 15,
    maximumEffectiveRange: 20,
    destruction: 'Low',
    spread: 10,
    fireRate: 830,
    type: 'Submachine Gun',
    magSize: 30,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 2.4,
    emptyReloadTime: 3.1,
    maxAmmo: 150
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
    emptyReloadTime: 2.4,
    maxAmmo: 60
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
    emptyReloadTime: 1.9,
    maxAmmo: 49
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
    emptyReloadTime: 2.1,
    maxAmmo: 45
}

const rg15_info: GunInfo = {
    name: 'RG15',
    closeDamage: 38,
    farDamage: 22,
    maximumEffectiveRange: 22,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 15,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.9,
    emptyReloadTime: 2.4,
    maxAmmo: 45
}

const q929_info: GunInfo = {
    name: 'Q-929',
    closeDamage: 60,
    farDamage: 30,
    maximumEffectiveRange: 12,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 10,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.8,
    emptyReloadTime: 2.1,
    maxAmmo: 50
}

const reaperMk2_info: GunInfo = {
    name: 'Reaper Mk2',
    closeDamage: 31,
    farDamage: 18,
    maximumEffectiveRange: 20,
    destruction: 'Low',
    spread: 20,
    fireRate: 765,
    type: 'Machine Pistol',
    magSize: 33,
    fullAuto: true,
    bulletCount: 1,
    reloadTime: 0.34,
    emptyReloadTime: 2.85,
    maxAmmo: 133
}

const mk1_9mm_info: GunInfo = {
    name: 'Mk1 9mm',
    closeDamage: 48,
    farDamage: 27,
    maximumEffectiveRange: 12,
    destruction: 'Low',
    spread: 10,
    fireRate: 550,
    type: 'Handgun',
    magSize: 13,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 1.6,
    emptyReloadTime: 1.9,
    maxAmmo: 52
}

const d50_info: GunInfo = {
    name: 'D-50',
    closeDamage: 71,
    farDamage: 35,
    maximumEffectiveRange: 12,
    destruction: 'High',
    spread: 5,
    fireRate: 550,
    type: 'Handgun',
    magSize: 7,
    fullAuto: false,
    bulletCount: 1,
    reloadTime: 2,
    emptyReloadTime: 2.5,
    maxAmmo: 35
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

const smokeGrenade_info: GadgetInfo = {
    name: 'Smoke Grenade',
    description: 'Grenade that emits smoke which obscures vision.'
}

const hardBreach_info: GadgetInfo = {
    name: 'Hard Breach Charge',
    description: 'Deployable charge capable of breaching a medium hole in breakable and reinforced surfaces.'
}

const deployableShield_info: GadgetInfo = {
    name: 'Deployable Shield',
    description: 'Deployable crouch-height cover that blocks all weapon damage.'
}

const flashbang_info: GadgetInfo = {
    name: 'Flash Grenade',
    description: 'Delivers a non-lethal explosion that blinds nearby people.'
}

const impactGrenade_info: GadgetInfo = {
    name: 'Impact Grenade',
    description: 'Grenade that explodes on impact.'
}

const nitrocell_info: GadgetInfo = {
    name: 'Nitro CEll',
    description: 'Remote detonation C4 explosive.'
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
        description: 'Fires an explosive Breach Round that burrows into a surface and automatically detonates.',
        amount: 1
    },
    primaries: [g36c_info, r4c_info],
    secondaries: [fiveSeven_info, m45Meusoc_info],
    gadgets: [
        {
            gadget: claymore_info,
            amount: 2
        },
        {
            gadget: breachCharge_info,
            amount: 3
        }
    ]
}

const yang_info: OperatorInfo = {
    name: 'Yang',
    side: 'Attack',
    origin: 'China',
    specialties: ['Front Line', 'Map Control'],
    difficulty: 3,
    speed: 2,
    health: 2,
    utility: {
        name: 'Candela',
        description: 'Cluster of flash charges that can either be anchored on a surface or rolled out like a grenade.',
        amount: 4
    },
    primaries: [t95_info, six12_info],
    secondaries: [q929_info, reaperMk2_info],
    gadgets: [
        {
            gadget: smokeGrenade_info,
            amount: 2
        },
        {
            gadget: hardBreach_info,
            amount: 2
        }
    ]
}

const animal_info: OperatorInfo = {
    name: 'Animal',
    side: 'Attack',
    origin: 'Canadian Wilderness',
    specialties: ['Soft Breach', 'Entry Frag'],
    difficulty: 1,
    speed: 2,
    health: 2,
    utility: {
        name: 'Skeleton Key',
        description: 'Toggles under-barrel shotgun attachment on his main weapon.',
        amount: 1
    },
    primaries: [c8sfw_info, camrs_info],
    secondaries: [mk1_9mm_info],
    gadgets: [
        {
            gadget: claymore_info,
            amount: 2
        },
        {
            gadget: flashbang_info,
            amount: 2
        }
    ]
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
        description: 'Sets remote detonated toxic gas charges.',
        amount: 3
    },
    primaries: [m500_info, fmg9_info],
    secondaries: [p226_info, smg11_info],
    gadgets: [
        {
            gadget: barbedWire_info,
            amount: 2
        },
        {
            gadget: proximityAlarm_info,
            amount: 3
        }
    ]
}

const keller_info: OperatorInfo = {
    name: 'Kellers Mom',
    side: 'Defense',
    origin: 'Nighthaven',
    specialties: ['Crowd Control', 'Entry Denial'],
    difficulty: 1,
    speed: 3,
    health: 1,
    utility: {
        name: 'Grzmot Mine',
        description: 'Concussion proximity mines that can be anchored on surfaces, impairing hearing and causing a dizzying effect.',
        amount: 3
    },
    primaries: [scorpionEvo_info, fo12_info],
    secondaries: [rg15_info],
    gadgets: [
        {
            gadget: barbedWire_info,
            amount: 2
        },
        // {
        //     gadget: deployableShield_info,
        //     amount: 1
        // },
        {
            gadget: impactGrenade_info,
            amount: 2
        }
    ]
}

const viking_info: OperatorInfo = {
    name: 'Viking',
    side: 'Defense',
    origin: 'Navy POLRBRZ',
    specialties: ['Intel', 'Support'],
    difficulty: 2,
    speed: 2,
    health: 2,
    utility: {
        name: 'Black Eye',
        description: 'Can set up "Black Eye" cameras, feed accessible by whole team via observation tools.',
        amount: 3
    },
    primaries: [mpx_info, spas12_info],
    secondaries: [d50_info],
    gadgets: [
        {
            gadget: impactGrenade_info,
            amount: 2
        },
        {
            gadget: nitrocell_info,
            amount: 1
        }
    ]
}

//! Available Operators
export const availableOperators: OperatorInfo[] = [
    blowUpGirl_info,
    smoker_info,
    keller_info,
    yang_info,
    animal_info,
    viking_info
]