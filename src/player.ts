import type { Socket } from "socket.io"
import { matches, players } from "../index.js"
import { Cameras, findMatch, WinConditions } from "./match.js"
import Match from "./match.js"
import Config from "./config.js"
import Gun from "./gun.js"
import { assignOperatorByName, Operator } from "./operator.js"
import type { FormbarUser } from "./formbarAuth.js"
import SerializedPlayer from "../shared/serializedPlayer.js"
import PlayerInfo from "../shared/playerInfo.js"
import Map from "./map.js"
import saveMap from "./saveMap.js"
import path from "path"
import fs from 'fs';
import Drone from "./drone.js"
import GrzmotObject from "./grzmotObject.js"
import Grenade from "./grenade.js"
import BarbedWire from "./barbedWire.js"
import FlashBang from "./flashbang.js"
import NitroCell from "./nitroCell.js"
import ImpactGrenade from "./impactGrenade.js"
import Z8Projectile from "./z8Projectile.js"
import PhysicsObject from "./physicsObject.js"
import GrzmotArea from "./grzmotArea.js"
import SmokeGrenade from "./smokeGrenade.js"
import Candela from "./candela.js"
import BlackEye from "./blackEye.js"
let takenPromptIDs: number[] = []

function getGoodID(): number {
    let id = 1
    while (takenPromptIDs.includes(id)) id++
    takenPromptIDs.push(id)
    return id
}

function isSafeUsername(name: unknown): name is string {
    if (typeof name !== 'string') return false

    const trimmedName = name.trim()
    if (!trimmedName || trimmedName.length > 32) return false

    // Reject markup characters and control characters. This prevents names
    // from becoming HTML and avoids malformed text from untrusted input.
    return !/[<>&"'`]/u.test(trimmedName) && !/[\u0000-\u001F\u007F]/u.test(trimmedName)
}

export default class Player {
    id: number
    socket: Socket
    active: boolean

    formbarID: string | number | null = null
    formbarName: string = ''

    inGame: boolean
    match: Match | null = null
    team: string | null = null

    keys: Record<string, boolean> = {}
    resetKeys: Record<string, boolean> = {}

    x: number | null = null
    y: number | null = null
    z: number | null = null
    xVel: number = 0
    yVel: number = 0

    viewingX: number = 0
    viewingY: number = 0
    viewingZ: number = 0

    utilGun: Gun | null = null

    activeCam: number | null = null
    ownedCams: Cameras = []

    detonableUtil: Z8Projectile | null = null
    detonableGadget: NitroCell | null = null

    defaultThrowSpeed: number = 40
    flashBanged: number = 0 // Represents the alpha amount to cover the screen with white
    inSmoke: boolean = false

    aimDir: number = 0
    mouseX: number = 0
    mouseY: number = 0

    utilCount: number = 0
    gadgetCount: number = 0

    kills: number = 0
    deaths: number = 0

    leftMouseDown: boolean = false
    leftMouseReset: boolean = true
    middleMouseDown: boolean = false

    canDetonateUtil: boolean = false
    canDetonateGadget: boolean = false

    primary: Gun | null = null
    secondary: Gun | null = null
    selectedWeapon: Gun | null = null
    preferredPrimary: string | null = null
    preferredSecondary: string | null = null
    preferredGadget: string | null = null

    operator: Operator | null = null

    health: number = 0
    dead: boolean = false
    maxHealth: number = 0
    username: string

    respawning: boolean = false
    chosenSpawn: string = ''

    hasDefuser: boolean = false
    vKeyDown: boolean = false
    gKeyDown: boolean = false
    specialUtilityKeyDown: boolean = false
    fiveKeyDown: boolean = false
    canDefuse: boolean = false

    receivedMap: boolean = false

    constructor(id: number, socket: Socket, formbarUser?: FormbarUser) {
        this.id = id
        this.username = ''
        this.socket = socket
        this.active = true

        this.inGame = false

        if (formbarUser) this.setFormbarUser(formbarUser)

        this.setupListeners()
        players.push(this)
    }

    setFormbarUser(user: FormbarUser) {
        this.formbarID = user.id
        this.formbarName = isSafeUsername(user.displayName) ? user.displayName.trim() : ''
        if (!this.username) this.username = this.formbarName
    }

    /*
     ::::::::   ::::::::   ::::::::  :::    ::: :::::::::: :::::::::::
    :+:    :+: :+:    :+: :+:    :+: :+:   :+:  :+:            :+:
    +:+        +:+    +:+ +:+        +:+  +:+   +:+            +:+
    +#++:++#++ +#+    +:+ +#+        +#++:++    +#++:++#       +#+
           +#+ +#+    +#+ +#+        +#+  +#+   +#+            +#+
    #+#    #+# #+#    #+# #+#    #+# #+#   #+#  #+#            #+#
     ########   ########   ########  ###    ### ##########     ###
    */
    setupListeners() {
        this.socket.on('chooseOp', (opName) => {
            const match = this.match
            if (!match || !this.team || (this.inGame && !match.roundTransition)) return

            this.operator = assignOperatorByName(this.team, this.match?.winCondition || '', opName)

            match.players.forEach(player => {
                player.socket.emit('gameState', match.serializeFor(player))
            })
        })

        this.socket.on('chooseSpawn', (spawn: string) => {
            this.chosenSpawn = spawn
        })

        this.socket.on('choosePrimary', (gun: string) => {
            this.preferredPrimary = gun
        })

        this.socket.on('chooseSecondary', (gun: string) => {
            this.preferredSecondary = gun
        })

        this.socket.on('chooseGadget', (gadget: string) => {
            this.preferredGadget = gadget
        })

        this.socket.on('requestTeamSwitch', () => {
            if (!this.match) return
            this.match.requestTeamSwitch(this)
        })

        this.socket.on('requestGameState', () => {
            if (!this.match) return
            this.socket.emit('gameState', this.match.serializeFor(this))
        })

        this.socket.on('updateInput', input => {
            if (input && typeof input === 'object' && 'keys' in input) {
                this.keys = input.keys ?? {}
                if (Number.isFinite(input.mouseX)) this.mouseX = input.mouseX
                if (Number.isFinite(input.mouseY)) this.mouseY = input.mouseY
                this.aimDir = input.aimDir
                for (let key in this.keys) {
                    if (this.keys[key] === false) this.resetKeys[key] = true
                }
            } else {
                this.keys = input ?? {}
            }
        })

        this.socket.on('mousedown', (data) => {
            if (data.button == 0) {
                this.leftMouseDown = true
                this.aimDir = data.direction
            }

            if (data.button == 1) {
                this.middleMouseDown = true
                this.aimDir = data.direction
            }
        })

        this.socket.on('mouseup', (data) => {
            if (data.button == 0) {
                this.leftMouseDown = false
                this.aimDir = data.direction
                this.leftMouseReset = true
            }

            if (data.button == 1) {
                this.middleMouseDown = false
                this.aimDir = data.direction
            }
        })

        this.socket.on('noReceive', () => this.receivedMap = false)
        this.socket.on('receivedMap', () => this.receivedMap = true)

        this.socket.on('mousemove', (data) => {
            this.aimDir = data.direction
        })

        this.socket.on('leaveLobby', () => {
            if (this.inGame || !this.match) return
            this.match.leave(this)
            this.receivedMap = false
            this.socket.emit('redirect', '/')
        })

        this.socket.on('changeUsername', (name) => {
            if (!isSafeUsername(name)) return
            this.username = name.trim()
        })

        this.socket.on('ping', () => this.socket.emit('ping'))

        // Map maker
        this.socket.on('saveMap', (map: Map, ack?: (response: { ok: boolean; error?: string }) => void) => {
            try {
                saveMap(map)
                ack?.({ ok: true })
            } catch (error) {
                console.error('Failed to save map:', error)
                ack?.({ ok: false, error: error instanceof Error ? error.message : 'Unknown save error' })
            }
        })

        this.socket.on('requestMap', (name: string) => {
            const requestedName = String(name ?? '').trim();

            if (!requestedName) {
                this.socket.emit('loadMap', null);
                return;
            }

            const mapsDir = path.join(process.cwd(), 'maps');
            const normalizedName = path.basename(requestedName);
            const candidates = normalizedName.endsWith('.json')
                ? [normalizedName]
                : [normalizedName, `${normalizedName}.json`];

            const mapPath = candidates
                .map(candidate => path.join(mapsDir, candidate))
                .find(candidatePath => fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile());

            if (!mapPath) {
                this.socket.emit('loadMap', null);
                return;
            }

            try {
                const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
                this.socket.emit('loadMap', mapData as Map);
            } catch (error) {
                console.error(`Failed to read map at ${mapPath}:`, error);
                this.socket.emit('loadMap', null);
            }
        })
    }

    resetKey(key: string) {
        this.resetKeys[key] = false
    }

    keyDown(key: string) {
        if (this.keys[key] && this.resetKeys[key]) {
            this.resetKeys[key] = false
            return true
        }

        return false
    }

    resetSocketListeners() {
        this.socket.removeAllListeners()
        this.setupListeners()
    }

    prompt(prompt: string): Promise<any> {
        const id = getGoodID()
        this.socket.emit('prompt', prompt, id)

        return new Promise(resolve => {
            this.socket.once('response', (res: any, respId: number) => {
                if (respId === id) resolve(res)
                else resolve(null)
            })
        })
    }
    /*
    :::    ::: :::::::::  :::::::::      ::: ::::::::::: ::::::::::
    :+:    :+: :+:    :+: :+:    :+:   :+: :+:   :+:     :+:
    +:+    +:+ +:+    +:+ +:+    +:+  +:+   +:+  +:+     +:+
    +#+    +:+ +#++:++#+  +#+    +:+ +#++:++#++: +#+     +#++:++#
    +#+    +#+ +#+        +#+    +#+ +#+     +#+ +#+     +#+
    #+#    #+# #+#        #+#    #+# #+#     #+# #+#     #+#
     ########  ###        #########  ###     ### ###     ##########
    */
    update() {
        this.inGame = true
        this.socket.emit('you', this.serialize())

        if (this.flashBanged > 0) {
            this.flashBanged -= 0.005
        } else {
            this.flashBanged = 0
        }

        // Check if alive
        if (this.health <= 0) {
            this.dead = true
            this.activeCam = null
            this.health = 0

            if (this.match?.winCondition == 'FFA' && !this.respawning) {
                setTimeout(() => {
                    this.match?.respawnPlayer(this)
                    this.respawning = false
                }, 5 * 1000)

                this.respawning = true
            }
        }

        if (this.dead || this.keys.x) {
            if (this.match && this.match.winCondition == 'bomb' && this.hasDefuser) {
                this.hasDefuser = false
                this.match.dropDefuser(this)
            }

            if (this.dead) return
        }

        if (this.keys.v && !this.dead) {
            if (!this.vKeyDown) this.match?.breakWall(this)
            this.vKeyDown = true
        } else {
            this.vKeyDown = false
        }

        if (this.keyDown('e')) {
            if (Number.isFinite(this.activeCam)) {
                if (this.activeCam as number < this.ownedCams.length) {
                    (this.activeCam as number)++
                }
            }
        }

        if (this.keyDown('q')) {
            if (Number.isFinite(this.activeCam)) {
                if (this.activeCam as number > 1) {
                    (this.activeCam as number)--
                }
            }
        }

        if (this.keys.g && !this.dead) {
            if (!this.gKeyDown && this.match && this.x !== null && this.y !== null && this.z !== null) {
                if (this.gadgetCount > 0 && !this.canDetonateGadget) {
                    switch (this.operator!.gadget.name) {
                        case 'Flash Grenade':
                            new FlashBang(this.x, this.y, 20, this.z, this.aimDir, this.defaultThrowSpeed, this.match)
                            break
                        case 'Barbed Wire':
                            new BarbedWire(this.x, this.y, this.z, this.match)
                            break
                        case 'Impact Grenade':
                            new ImpactGrenade(this.x, this.y, 20, this.z, this.aimDir, this.defaultThrowSpeed, this.match)
                            break
                        case 'Nitro Cell':
                            let foo = new NitroCell(this.x, this.y, 20, this.z, this.aimDir, this.defaultThrowSpeed, this.match, this)
                            this.detonableGadget = foo
                            break
                        case 'Claymore':
                            break
                        case 'Breach Charge':
                            break
                        case 'Proximity Alarm':
                            break
                        case 'Smoke Grenade':
                            new SmokeGrenade(this.x, this.y, this.z, this.aimDir, this.defaultThrowSpeed, this.match)
                            break
                        default:
                            break
                    }

                    this.gadgetCount--
                } else {
                    this.detonableGadget?.detonate()
                    this.detonableGadget = null
                }
            }
            this.gKeyDown = true
        } else {
            this.gKeyDown = false
        }

        if (this.middleMouseDown && !this.dead) {
            if (!this.specialUtilityKeyDown && this.match && this.x !== null && this.y !== null && this.z !== null) {
                if (this.utilCount > 0 && !this.canDetonateUtil) {
                    switch (this.operator?.info.utility.name) {
                        case 'Compound Z8':
                            let foo = new Z8Projectile(this.x, this.y, 20, this.z, this.aimDir, this.defaultThrowSpeed, this.match, this)
                            this.detonableUtil = foo
                            this.utilCount--
                            break
                        case 'Grzmot Mine':
                            new GrzmotObject(this.x, this.y, this.z, this.aimDir, this.defaultThrowSpeed, this.match)
                            this.utilCount--
                            break
                        case 'M120 CREM':
                        case 'Skeleton Key':
                            if (this.selectedWeapon!.name !== this.utilGun?.name) this.selectedWeapon = this.utilGun
                            else this.selectedWeapon = this.primary
                            break
                        case 'Candela':
                            new Candela(this.x, this.y, 20, this.z, this.aimDir, this.defaultThrowSpeed, this.match)
                            this.utilCount--
                            break
                        case 'Black Eye':
                            new BlackEye(this.x, this.y, this.z, this.aimDir, this.defaultThrowSpeed, this.match, this, this.match!.cameras.length + 1)
                            break
                        default:
                            break
                    }
                } else {
                    this.detonableUtil?.detonate()
                    this.detonableUtil = null
                }
            }
            this.specialUtilityKeyDown = true
        } else {
            this.specialUtilityKeyDown = false
        }

        if (this.match) {
            this.canDefuse = this.hasDefuser && !this.dead &&
                this.match.stories[this.z!]!.bombs // Check to see if the player with the defuser is in a valid defuse area
                    .filter(bomb => bomb.siteGroup === this.match!.currentSiteGroup)
                    .some(bomb =>
                        this.match!.stories[this.z!]!.defuseAreas.some(area =>
                            area.for === bomb.siteGroup &&
                            this.x! / Config.gridCellSize >= area.x1 && this.x! / Config.gridCellSize <= area.x2 + 1 && this.y! / Config.gridCellSize >= area.y1 && this.y! / Config.gridCellSize <= area.y2 + 1
                        )
                    ) && !this.match.defusing // Can't defuse if already defusing
        }

        if (this.match?.winCondition == 'bomb' && this.hasDefuser && !this.activeCam) { // Plant the defuser
            if (this.keys.f && !this.match.defusing) this.match.beginDefuse(this)
            if (!this.keys.f && this.match.defusing) this.match.quitDefuse()
        }

        if (this.match?.winCondition == 'bomb' && this.team == 'team2' && !this.activeCam) { // Disable the defuser
            if (this.keys.f && !this.match.disablingDefuser) this.match.beginDisableDefuser(this)
            if (!this.keys.f && this.match.disablingDefuser && this.match.disabler == this) this.match.quitDisableDefuser()
        }

        if (this.match?.winCondition == 'bomb' && this.hasDefuser && this.match.defusing) return
        if (this.match?.winCondition == 'bomb' && this.match.disabler == this && this.match.disablingDefuser) return

        // Vertical movement
        if (this.keys.w && !this.keys.s && !this.activeCam) this.yVel -= 5 - this.operator!.info!.speed! + 1
        else if (this.keys.s && !this.keys.w && !this.activeCam) this.yVel += 5 + this.operator!.info!.speed! - 1
        else this.yVel *= 0.8

        // Horizontal movement
        if (this.keys.a && !this.keys.d && !this.activeCam) this.xVel -= 5 - this.operator!.info!.speed! + 1
        else if (this.keys.d && !this.keys.a && !this.activeCam) this.xVel += 5 + this.operator!.info!.speed! - 1
        else this.xVel *= 0.8

        // Remove all velocity if below threshold
        if (Math.abs(this.yVel) <= 0.1) this.yVel = 0
        if (Math.abs(this.xVel) <= 0.1) this.xVel = 0

        let threshold = 100 + (this.operator!.info!.speed! - 1) * 25

        this.xVel = this.xVel >= threshold ? threshold : this.xVel
        this.xVel = this.xVel <= -threshold ? -threshold : this.xVel
        this.yVel = this.yVel >= threshold ? threshold : this.yVel
        this.yVel = this.yVel <= -threshold ? -threshold : this.yVel

        // --- Collision and sliding logic ---
        // Assume player is a circle with radius 50 (same as bullet hitbox)
        const radius = 50;
        let newX = this.x! + this.xVel * (Config.relayMs / 200);
        let newY = this.y! + this.yVel * (Config.relayMs / 200);

        // Slide on X axis
        let collidedX = false;

        for (const wall of this.match!.stories[this.z!]!.walls) {
            const rect = wall.toRectangle();
            if (circleIntersectsRect(newX, this.y!, radius, rect)) {
                collidedX = true;
                break;
            }
        }

        if (!collidedX) {
            this.x = newX;
        } else {
            this.xVel = 0;
        }

        // Slide on Y axis
        let collidedY = false;
        if (this.match) {
            for (const wall of this.match.stories[this.z!]!.walls) {
                const rect = wall.toRectangle();
                if (circleIntersectsRect(this.x!, newY, radius, rect)) {
                    collidedY = true;
                    break;
                }
            }
        }
        if (!collidedY) {
            this.y = newY;
        } else {
            this.yVel = 0;
        }

        // Switch weapon
        if (this.keys['1'] && !this.secondary!.racking && !this.activeCam) {
            this.selectedWeapon = this.primary
            if (this.secondary?.reloading) this.secondary.quitReload()
            if (this.primary!.bulletsInMag >= 1 && !this.primary!.bulletInChamber) this.primary?.beginRack()

        } else if (this.keys['2'] && !this.primary!.racking && !this.activeCam) {
            this.selectedWeapon = this.secondary
            if (this.primary?.reloading) this.primary.quitReload()
            if (this.secondary!.bulletsInMag >= 1 && !this.secondary!.bulletInChamber) this.secondary?.beginRack()
        }

        if (this.leftMouseDown && this.selectedWeapon) {
            if (this.selectedWeapon.fullAuto || this.leftMouseReset) this.selectedWeapon.fire(this)
        }

        if (this.keys.r && !this.activeCam) this.selectedWeapon!.beginReload()

        // Drone
        if (this.keys['5'] && !this.fiveKeyDown) {
            this.fiveKeyDown = true
            if (this.ownedCams.length === 0) {
                let drone = new Drone(this.x!, this.y!, this.z!, this.aimDir, 20, this.match!, this, this.match!.cameras.length + 1)
                this.activeCam = drone.camId
            } else {
                if (this.activeCam !== null) {
                    this.activeCam = null
                } else {
                    this.activeCam = this.ownedCams[0]!.camId
                }
            }
        } else if (!this.keys['5']) {
            this.fiveKeyDown = false
        }

        // Camera stick to player or drone
        if (this.activeCam === null) {
            this.viewingX = this.x!
            this.viewingY = this.y!
            this.viewingZ = this.z!
        } else {
            let drone = this.ownedCams.find(d => d.camId === this.activeCam)
            if (drone) {
                this.viewingX = drone.x
                this.viewingY = drone.y
                this.viewingZ = drone.floor
            } else {
                // Fallback so no breaky
                this.viewingX = this.x!
                this.viewingY = this.y!
                this.viewingZ = this.z!
            }
        }

        // Reset mouse for semi-auto guns
        if (this.leftMouseDown && this.leftMouseReset) this.leftMouseReset = false
    }

    serialize(): SerializedPlayer {
        return {
            hasDefuser: this.hasDefuser,
            canDefuse: this.canDefuse,
            x: this.x!,
            y: this.y!,
            z: this.z!,
            activeCam: this.activeCam,
            viewingX: this.viewingX,
            viewingY: this.viewingY,
            viewingZ: this.viewingZ,
            id: this.id!,
            username: this.username,
            team: this.team!,
            health: this.health,
            maxHealth: this.maxHealth,
            dead: this.dead,
            primary: this.primary?.serialize(),
            secondary: this.secondary?.serialize(),
            utilGun: this.utilGun?.serialize(),
            utility: this.operator?.info.utility,
            utilCount: this.utilCount,
            gadgetCount: this.gadgetCount,
            gadget: this.operator?.gadget,
            selectedWeapon: this.selectedWeapon?.serialize(),
            kills: this.kills,
            deaths: this.deaths,
            flashBanged: this.flashBanged
        }
    }

    serializeGameInfo(): PlayerInfo {
        return {
            id: this.id!,
            username: this.username,
            team: this.team!,
            dead: this.dead
        }
    }
}

export function circleIntersectsRect(cx: number, cy: number, radius: number, rect: { xMin: number, yMin: number, xMax: number, yMax: number }) {
    // Find the closest point to the circle within the rectangle
    const closestX = Math.max(rect.xMin, Math.min(cx, rect.xMax));
    const closestY = Math.max(rect.yMin, Math.min(cy, rect.yMax));
    // Calculate the distance between the circle's center and this closest point
    const dx = cx - closestX;
    const dy = cy - closestY;
    return (dx * dx + dy * dy) <= (radius * radius);
}
