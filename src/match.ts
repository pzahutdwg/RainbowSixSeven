import { clearInterval } from "timers"
import fs from 'fs'
import path from 'path'
import { matches, sendMatches } from "../index.js"
import Bullet, { SerializedBullet } from "./bullet.js"
import Config from "./config.js"
import Player, { circleIntersectsRect } from "./player.js"
import Wall from "./wall.js"
import Bomb from "./bomb.js"
import FloorArea from "./floorArea.js"
import { DefuseArea, SpawnArea } from "./map.js"
import GameState from "../shared/gameState.js"
import Story from "./story.js"
import { assignOperatorByName, Operator } from "./operator.js"
import { availableOperators, MapInfo } from "../shared/info.js"
import PhysicsObject from "./physicsObject.js"
import Drone from "./drone.js"
import EffectRadius from "./effectRadius.js"
import BlackEye from "./blackEye.js"

export type WinConditions = 'LMS' | 'bomb' | 'FFA'
export type Cameras = Array<Drone | BlackEye>

export default class Match {
    mode: number // Amount of players per team or max players in FFA
    winCondition: WinConditions

    id: number = 0
    creator: number | string = 'unknown'

    timeCreated: string

    gameStateInterval: NodeJS.Timeout | null = null

    waiting: boolean = true
    startCountdown: NodeJS.Timeout | null = null

    tick: number = 0

    winner: Player | null = null
    players: Player[] = []
    team1: Player[] = []
    team2: Player[] = []
    teamSwitchRequests: Set<number> = new Set()
    team1Points: number = 0
    team2Points: number = 0

    firstTo: number = 4
    overtime: boolean = false
    overtimeTeam: 'team1' | 'team2' | null = null
    overtimeWins: number = 0
    roundsCompleted: number = 0
    roundNumber: number = 1
    roundWinner: 'team1' | 'team2' | null = null
    roundTransition: boolean = false
    roundTransitionTime: number = 20 * 1000 //! Change later
    roundTransitionTimeout: NodeJS.Timeout | null = null

    roundDone: boolean = false

    bullets: Bullet[] = []
    bulletIterator: number = 0
    physicsObjects: PhysicsObject[] = []
    effects: EffectRadius[] = []
    stories: Story[] = []
    currentSiteGroup: string = ''

    cameras: Cameras = []

    defuserDropped: boolean = false
    defuserX: number = 0
    defuserY: number = 0
    defuserZ: number = 0

    mapInfo: MapInfo = {
        sites: [],
        spawns: [],
        name: ''
    }

    plantDefuserTime: number = 7.5 * 1000 // Time it takes to plant the defuser
    defusing: boolean = false
    plantDefuserTimeout: NodeJS.Timeout | null = null
    defused: boolean = false

    bombDefuseTime: number = 30 * 1000 // Time it takes for the bombs to be defused after the defuser is planted
    bombDefuseTimeout: NodeJS.Timeout | null = null
    defuserPlanted: boolean = false

    matchTime: number = 2 * 60 * 1000 // Time before the defuser must be planted
    matchTimeout: NodeJS.Timeout | null = null
    timeUp: boolean = false

    disableDefuserTimeout: NodeJS.Timeout | null = null
    disablingDefuser: boolean = false
    defuserDisabled: boolean = false
    disabler: Player | null = null

    teamsSwitched: boolean = false

    prepPhaseTime: number = 45 * 1000
    prepPhaseTimeout: NodeJS.Timeout | null = null

    constructor(mode: number, winCondition: WinConditions) {
        this.timeCreated = new Date().toString()
        this.mode = mode // Represents the amount of players on one team. For example, mode would be 1 if you are playing a 1v1.
        this.winCondition = winCondition
        /*
        LMS (Last Man Standing): Last player alive wins. Players do not respawn.
        bomb: Team 1 defuses the bomb to win.
        FFA (Free For All): Last player alive wins. No teams. Players respawn after 5 seconds.
        */
        while (matches.some(m => m.id === this.id)) this.id++
        matches.push(this)
        sendMatches()
    }
    /*
    :::::::::  :::::::::: :::::::::: :::    :::  ::::::::  :::::::::: :::::::::
    :+:    :+: :+:        :+:        :+:    :+: :+:    :+: :+:        :+:    :+:
    +:+    +:+ +:+        +:+        +:+    +:+ +:+        +:+        +:+    +:+
    +#+    +:+ +#++:++#   :#::+::#   +#+    +:+ +#++:++#++ +#++:++#   +#++:++#:
    +#+    +#+ +#+        +#+        +#+    +#+        +#+ +#+        +#+    +#+
    #+#    #+# #+#        #+#        #+#    #+# #+#    #+# #+#        #+#    #+#
    #########  ########## ###         ########   ########  ########## ###    ###
    */
    beginDefuse(player: Player) {
        const story = this.stories[player.z!]!
        const canDefuse = player.hasDefuser && player.canDefuse && !this.defusing // Can't defuse if already defusing

        if (!canDefuse) return
        this.defusing = true

        this.defuserX = player.x!
        this.defuserY = player.y!
        this.defuserZ = player.z!
        this.plantDefuserTimeout = setTimeout(() => {
            this.defusing = false
            this.defuserPlanted = true
            player.hasDefuser = false

            this.bombDefuseTimeout = setTimeout(() => {
                this.defused = true
            }, this.bombDefuseTime)

        }, this.plantDefuserTime)
    }

    quitDefuse() {
        if (!this.defusing || !this.plantDefuserTimeout) return

        clearTimeout(this.plantDefuserTimeout)
        this.plantDefuserTimeout = null
        this.defusing = false
    }

    beginDisableDefuser(player: Player) {
        if (!this.defuserPlanted || player.team != 'team2' || this.disablingDefuser) return

        const canDisable =
            this.stories[player.z!]!.bombs // Check to see if the player with the defuser is in a valid defuse area
                .filter(bomb => bomb.siteGroup === this.currentSiteGroup)
                .some(bomb =>
                    this.stories[player.z!]!.defuseAreas.some(area =>
                        area.for === bomb.siteGroup &&
                        player.x! / Config.gridCellSize >= area.x1 && player.x! / Config.gridCellSize <= area.x2 + 1 && player.y! / Config.gridCellSize >= area.y1 && player.y! / Config.gridCellSize <= area.y2 + 1
                    )
                ) &&
            (player.x! - this.defuserX) ** 2 +
            (player.y! - this.defuserY) ** 2 <= 200 * 200 && player.z == this.defuserZ

        if (!canDisable) return

        this.disabler = player
        this.disablingDefuser = true

        this.disableDefuserTimeout = setTimeout(() => {
            this.quitDefuse()
            this.defuserPlanted = false
            this.defuserDisabled = true
            this.disablingDefuser = false
            this.disabler = null
            this.disableDefuserTimeout = null
        }, this.plantDefuserTime)
    }

    quitDisableDefuser() {
        if (!this.disablingDefuser || !this.disableDefuserTimeout) return

        this.disabler = null

        clearTimeout(this.disableDefuserTimeout)
        this.disableDefuserTimeout = null
        this.disablingDefuser = false
    }

    /*
    ::::::::::: :::::::: ::::::::::: ::::    :::
        :+:    :+:    :+:    :+:     :+:+:   :+:
        +:+    +:+    +:+    +:+     :+:+:+  +:+
        +#+    +#+    +:+    +#+     +#+ +:+ +#+
        +#+    +#+    +#+    +#+     +#+  +#+#+#
    #+# #+#    #+#    #+#    #+#     #+#   #+#+#
     #####      ######## ########### ###    ####
    */
    join(player: Player) {
        if (this.players.some(p => p.id == player.id)) return

        if (this.winCondition == 'FFA') { // FFA is different because mode represents the total players in the game, and all players are on the same team.
            if (this.players.length >= this.mode) return
            this.players.push(player)
            player.socket.emit('youJoined')
            player.team = 'team1'
            player.socket.emit('redirect', '/lobby')
            if (this.tick >= 1) {
                this.initPlayer(player)
                this.spawnPlayer(player)
            }

            if (this.players.length == 2) {
                this.players.forEach(p => p.socket.emit('starting'))
                if (!this.startCountdown) this.startCountdown = setTimeout(this.start.bind(this), 10 * 1000)
                this.waiting = false
            }

            player.match = this
            player.socket.emit('you', player.serialize())

            this.players.forEach(p => {
                p.socket.emit('playerJoined', player.id)
                p.socket.emit('gameState', this.serializeFor(p))
            })

            return true

        } else {

            if (this.players.length >= this.mode * 2) return

            this.players.push(player)

            player.socket.emit('youJoined')

            if (this.team1.length < this.mode) {
                this.team1.push(player)
                player.team = 'team1'
            }

            else if (this.team2.length < this.mode) {
                this.team2.push(player)
                player.team = 'team2'
            }

            player.socket.emit('redirect', '/lobby')

            if (this.players.length == this.mode * 2) {
                this.players.forEach(p => p.socket.emit('starting'))
                if (!this.startCountdown) this.startCountdown = setTimeout(this.start.bind(this), 10 * 1000)
                this.waiting = false
            }

            player.match = this
            player.socket.emit('you', player.serialize())

            this.players.forEach(p => {
                p.socket.emit('playerJoined', player.id)
                p.socket.emit('gameState', this.serializeFor(p))
            })

            return true
        }
    }

    initPlayer(player: Player) {
        player.x = 0
        player.y = 0
        player.z = 0
        player.inGame = true
        player.dead = false
        player.keys = {}
        player.leftMouseDown = false

        player.hasDefuser = false

        player.operator = player.operator || new Operator(availableOperators.find(op => (player.team == 'team1' && op.side == 'Attack') || (player.team == 'team2' && op.side == 'Defense'))!)
        player.operator.setProperties(player)
        player.selectedWeapon = player.primary
        player.primary?.beginRack()

        player.socket.emit('redirect', '/game')
        player.socket.emit('started')
    }

    respawnPlayer(player: Player) {
        player.dead = false
        player.hasDefuser = false
        player.operator = player.operator || new Operator(availableOperators.find(op => (player.team == 'team1' && op.side == 'Attack') || (player.team == 'team2' && op.side == 'Defense'))!)
        player.operator.setProperties(player)
        player.primary?.fillAmmo()
        player.secondary?.fillAmmo()
        player.selectedWeapon = player.primary
        player.primary?.beginRack()
        this.spawnPlayer(player)
    }

    requestTeamSwitch(player: Player) {
        if (player.inGame || !this.players.includes(player)) return

        if (this.teamSwitchRequests.has(player.id)) {
            this.teamSwitchRequests.delete(player.id)
        } else {
            this.teamSwitchRequests.add(player.id)

            const opposingTeam = player.team == 'team1' ? this.team2 : this.team1
            const partner = opposingTeam.find(p => this.teamSwitchRequests.has(p.id))
            if (partner) {
                this.teamSwitchRequests.delete(player.id)
                this.teamSwitchRequests.delete(partner.id)

                const playerTeam = player.team
                const partnerTeam = partner.team
                if (playerTeam == 'team1' && partnerTeam == 'team2') {
                    this.team1.splice(this.team1.indexOf(player), 1, partner)
                    this.team2.splice(this.team2.indexOf(partner), 1, player)
                } else if (playerTeam == 'team2' && partnerTeam == 'team1') {
                    this.team1.splice(this.team1.indexOf(partner), 1, player)
                    this.team2.splice(this.team2.indexOf(player), 1, partner)
                }

                player.team = partnerTeam
                partner.team = playerTeam
                player.socket.emit('you', player.serialize())
                partner.socket.emit('you', partner.serialize())
            }
        }

        this.broadcastGameState()
    }

    broadcastGameState() {
        this.players.forEach(p => p.socket.emit('gameState', this.serializeFor(p)))
    }

    /*
    :::        ::::::::::     :::     :::     ::: ::::::::::
    :+:        :+:          :+: :+:   :+:     :+: :+:
    +:+        +:+         +:+   +:+  +:+     +:+ +:+
    +#+        +#++:++#   +#++:++#++: +#+     +:+ +#++:++#
    +#+        +#+        +#+     +#+  +#+   +#+  +#+
    #+#        #+#        #+#     #+#   #+#+#+#   #+#
    ########## ########## ###     ###     ###     ##########
    */
    leave(player: Player) {
        if (this.startCountdown) clearTimeout(this.startCountdown); this.waiting = true; this.startCountdown = null
        this.players.splice(this.players.indexOf(player), 1)
        this.teamSwitchRequests.delete(player.id)
        if (player.team == 'team1') this.team1.splice(this.team1.indexOf(player), 1)
        else this.team2.splice(this.team2.indexOf(player), 1)

        if (player == this.disabler) this.disabler = null; this.quitDisableDefuser()
        if (player.hasDefuser) this.dropDefuser(player)

        this.players.forEach(p => {
            p.socket.emit('playerLeft', player.id)
            p.socket.emit('gameState', this.serializeFor(p))
        })

        player.match = null
        player.inGame = false
        player.team = null
    }

    /*
    :::::::::  :::::::::: :::::::: ::::::::::: ::::    :::      :::        ::::::::   ::::::::  :::::::::
    :+:    :+: :+:       :+:    :+:    :+:     :+:+:   :+:      :+:       :+:    :+: :+:    :+: :+:    :+:
    +:+    +:+ +:+       +:+           +:+     :+:+:+  +:+      +:+       +:+    +:+ +:+    +:+ +:+    +:+
    +#++:++#+  +#++:++#  :#:           +#+     +#+ +:+ +#+      +#+       +#+    +:+ +#+    +:+ +#++:++#+
    +#+    +#+ +#+       +#+   +#+#    +#+     +#+  +#+#+#      +#+       +#+    +#+ +#+    +#+ +#+
    #+#    #+# #+#       #+#    #+#    #+#     #+#   #+#+#      #+#       #+#    #+# #+#    #+# #+#
    #########  ########## ######## ########### ###    ####      ########## ########   ########  ###
    */

    beginStateLoop() {
        this.startRoundTimer()

        // Send the game-state every so many ms
        this.gameStateInterval = setInterval(() => {
            this.update()

            for (let player of this.players) {
                if (player.active) {
                    const state = this.serializeFor(player)
                    player.socket.emit('gameState', state)
                    if (state.stories.length > 0) player.receivedMap = true
                }
            }

        }, Config.relayMs)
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
        this.tick++

        // Do stuff ig
        if (!this.roundTransition) {
            for (let player of this.players) {
                if (player.active) player.update()
            }
        }

        // Check if a player is on a floor link
        for (const player of this.players) {
            for (const floorLink of this.stories[player.z!]!.floorLinks) {
                const xMin = floorLink.x1 * Config.gridCellSize
                const xMax = (floorLink.x2 + 1) * Config.gridCellSize

                const yMin = floorLink.y1 * Config.gridCellSize
                const yMax = (floorLink.y2 + 1) * Config.gridCellSize

                if (
                    player.x! - Config.gridCellSize >= xMin &&
                    player.x! + Config.gridCellSize <= xMax &&
                    player.y! - Config.gridCellSize >= yMin &&
                    player.y! + Config.gridCellSize <= yMax
                ) {
                    player.z = floorLink.linkedTo
                    break
                }
            }

            const floorAreas = this.stories[player.z!]!.floorAreas

            const playerLeft = player.x! - Config.gridCellSize
            const playerRight = player.x! + Config.gridCellSize
            const playerTop = player.y! - Config.gridCellSize
            const playerBottom = player.y! + Config.gridCellSize

            const onFloorArea = rectangleIntersectsFloorAreas(
                playerLeft,
                playerTop,
                playerRight,
                playerBottom,
                floorAreas
            )

            if (!onFloorArea) player.z = Math.max(0, player.z! - 1)

        }

        for (let bullet of this.bullets) {
            bullet.update()
        }

        for (const object of this.physicsObjects) {
            object.update()
        }

        for (const effect of this.effects) {
            effect.update()
        }

        // Check if player can pick up the defuser

        if (this.defuserDropped) {
            const player: Player | undefined = this.players.find(p =>
                p.active && !p.dead &&
                (p.x! - this.defuserX) * (p.x! - this.defuserX) +
                (p.y! - this.defuserY) * (p.y! - this.defuserY) <= 50 * 50 &&
                p.keys.f && p.team == 'team1' && this.defuserZ == p.z
            )

            if (player) {
                player.hasDefuser = true
                this.defuserDropped = false
            }
        }
        /*
        :::       ::: ::::::::::: ::::    :::
        :+:       :+:     :+:     :+:+:   :+:
        +:+       +:+     +:+     :+:+:+  +:+
        +#+  +:+  +#+     +#+     +#+ +:+ +#+
        +#+ +#+#+ +#+     +#+     +#+  +#+#+#
         #+#+# #+#+#      #+#     #+#   #+#+#
          ###   ###   ########### ###    ####
        */
        //! Check if win condition is met
        switch (this.winCondition) {

            case 'FFA': // Free for all
                if (this.timeUp) {
                    this.winner = this.players.sort((p1, p2) => p2.kills - p1.kills)[0]!
                    this.end()
                }

                break

            case 'LMS': // Last Man / Team Standing
                if (this.timeUp) this.resolveRound('team2')

                else if (this.team1.filter(p => !p.dead).length == 0) this.resolveRound('team2')

                else if (this.team2.filter(p => !p.dead).length == 0) this.resolveRound('team1')

                break

            case 'bomb':
                if (this.timeUp && !this.defusing && !this.defuserPlanted) { // The game clock is out
                    this.resolveRound('team2')
                } else if (this.defused) {
                    this.resolveRound('team1')
                } else if (this.defuserDisabled ||  // Team 2 disabled the defuser
                    (!this.defusing && !this.defused && this.team1.every(p => p.dead) && this.team2.some(p => !p.dead) && !this.defuserPlanted) // Team 2 eliminated team 1
                ) {
                    this.resolveRound('team2')
                } else if (this.team2.every(p => p.dead)) {
                    this.resolveRound('team1')
                }

                break
        }
    }

    /*
    :::::::::: ::::    ::: :::::::::
    :+:        :+:+:   :+: :+:    :+:
    +:+        :+:+:+  +:+ +:+    +:+
    +#++:++#   +#+ +:+ +#+ +#+    +:+
    +#+        +#+  +#+#+# +#+    +#+
    #+#        #+#   #+#+# #+#    #+#
    ########## ###    #### #########
    */
    switchTeams() {
        this.teamsSwitched = !this.teamsSwitched
        let temp1 = [...this.team1]
        let temp2 = [...this.team2]
        this.team2 = temp1
        this.team1 = temp2

        this.team2.forEach(p => p.team = 'team2')
        this.team1.forEach(p => p.team = 'team1')

        const points = this.team1Points
        this.team1Points = this.team2Points
        this.team2Points = points

        if (this.overtimeTeam == 'team1') this.overtimeTeam = 'team2'
        else if (this.overtimeTeam == 'team2') this.overtimeTeam = 'team1'
    }

    resetPlayers() {
        this.players.forEach(p => {
            p.inGame = true
            p.receivedMap = false
            p.flashBanged = 0
            p.ownedCams = []
            p.activeCam = null
            p.dead = false
            p.keys = {}
            p.leftMouseDown = false
            p.leftMouseReset = true
            p.xVel = 0
            p.yVel = 0
            p.hasDefuser = false
            p.operator = assignOperatorByName(p.team!, this.winCondition, p.operator?.name || null)
            p.operator.choosePrimary(p.preferredPrimary)
            p.operator.chooseSecondary(p.preferredSecondary)
            p.operator.chooseGadget(p.preferredGadget)
            p.gadgetCount = p.operator.gadgetCount
            p.utilCount = p.operator.utilCount
            p.operator.setProperties(p)
            p.selectedWeapon = p.primary
            p.primary?.beginRack()
            p.canDetonateGadget = false
            p.canDetonateUtil = false
        })
    }

    nextRound() {
        this.physicsObjects = []
        this.roundTransitionTimeout = null
        this.roundDone = false
        this.roundTransition = false
        this.roundNumber++
        this.roundWinner = null
        this.timeUp = false
        this.defuserDropped = false
        this.defusing = false
        this.defused = false
        this.defuserPlanted = false
        this.defuserDisabled = false
        this.disablingDefuser = false
        this.disabler = null
        this.bullets = []
        this.cameras = []
        this.effects = []

        if (this.plantDefuserTimeout) clearTimeout(this.plantDefuserTimeout)
        if (this.bombDefuseTimeout) clearTimeout(this.bombDefuseTimeout)
        if (this.disableDefuserTimeout) clearTimeout(this.disableDefuserTimeout)
        this.plantDefuserTimeout = null
        this.bombDefuseTimeout = null
        this.disableDefuserTimeout = null

        this.resetPlayers()

        this.loadMap('clubhouse2')
        this.chooseSite()
        if (this.winCondition == 'bomb') this.team1[0]!.hasDefuser = true
        this.players.forEach(p => {
            this.spawnPlayer(p)
            p.chosenSpawn = ''
        })
        this.startRoundTimer()
    }

    startRoundTimer() {
        if (this.matchTimeout) clearTimeout(this.matchTimeout)
        this.matchTimeout = setTimeout(() => {
            this.matchTimeout = null
            this.timeUp = true
        }, this.matchTime)
    }

    resolveRound(winningTeam: 'team1' | 'team2') {
        if (this.roundTransition || this.winner || this.roundDone) return
        this.roundsCompleted++
        this.roundDone = true
        this.roundWinner = winningTeam

        if (winningTeam == 'team1') this.team1Points++
        else this.team2Points++

        if (this.overtime) {
            if (this.overtimeTeam == winningTeam) this.overtimeWins++
            else {
                this.overtimeTeam = winningTeam
                this.overtimeWins = 1
            }
        } else if (this.team1Points == 3 && this.team2Points == 3) {
            this.overtime = true
            this.overtimeTeam = winningTeam
            this.overtimeWins = 1
        }


        setTimeout(() => {
            this.roundWinner = null
            this.roundTransition = true

            const matchIsOver = this.overtime
                ? this.overtimeWins >= 2
                : Math.max(this.team1Points, this.team2Points) >= this.firstTo

            if (matchIsOver) {
                this.winner = this[winningTeam][0]!
                this.end()
                return
            }

            if (this.roundsCompleted % 2 == 0) this.switchTeams()

            this.players.forEach(p => p.socket.emit('you', p.serialize()))

            this.roundTransitionTimeout = setTimeout(() => this.nextRound(), this.roundTransitionTime)
        }, 5 * 1000)
    }

    end() {
        if (this.gameStateInterval) {
            clearInterval(this.gameStateInterval)
            this.gameStateInterval = null
        }

        if (this.matchTimeout) clearTimeout(this.matchTimeout)
        if (this.roundTransitionTimeout) clearTimeout(this.roundTransitionTimeout)

        const playersToRemove = [...this.players]
        playersToRemove.forEach(p => {
            p.socket.emit('gameState', this.serializeFor(p))
            p.socket.emit('redirect', '/')
            this.leave(p)
        })

        matches.splice(matches.indexOf(this), 1)
    }

    dropDefuser(player: Player) {
        this.quitDefuse()
        this.defuserX = player.x!
        this.defuserY = player.y!
        this.defuserZ = player.z!
        this.defuserDropped = true
    }

    breakWall(player: Player) {
        if (player.dead || player.x == null || player.y == null || player.z == null) return

        const targetX = player.x + player.mouseX
        const targetY = player.y + player.mouseY
        const reach = Config.gridCellSize * 3
        if ((targetX - player.x) ** 2 + (targetY - player.y) ** 2 > reach ** 2) return

        const cellX = Math.floor(targetX / Config.gridCellSize)
        const cellY = Math.floor(targetY / Config.gridCellSize)

        const walls = this.stories[player.z]?.walls
        if (!walls) return

        const hitWall = walls.find(wall =>
            wall.destructible && !wall.seeThrough &&
            cellX >= wall.x1 && cellX <= wall.x2 &&
            cellY >= wall.y1 && cellY <= wall.y2
        )

        if (!hitWall) return
        const replacementWalls = hitWall.breakCell(cellX, cellY)
        const index = walls.indexOf(hitWall)
        if (!replacementWalls || index === -1) return

        walls.splice(index, 1, ...replacementWalls)
        this.players.forEach(p => p.receivedMap = false)
    }

    /*
     ::::::::  :::::::::     :::     :::       ::: ::::    :::
    :+:    :+: :+:    :+:  :+: :+:   :+:       :+: :+:+:   :+:
    +:+        +:+    +:+ +:+   +:+  +:+       +:+ :+:+:+  +:+
    +#++:++#++ +#++:++#+ +#++:++#++: +#+  +:+  +#+ +#+ +:+ +#+
           +#+ +#+       +#+     +#+ +#+    +#+    +#+  +#+#+#
    #+#    #+# #+#       #+#     #+#  #+#+# #+#+#  #+#   #+#+#
     ########  ###       ###     ###   ###   ###   ###    ####
    */
    isValidSpawnLocation(x: number, y: number, z: number, radius: number = 3): boolean {
        // Check if position overlaps with any solid walls
        if (z < 0 || z >= this.stories.length) return false
        for (const wall of this.stories[z]!.walls) {
            const rect = wall.toRectangle()
            // Check if circle at (x, y) with given radius overlaps with wall rectangle
            const closestX = Math.max(rect.xMin, Math.min(x, rect.xMax))
            const closestY = Math.max(rect.yMin, Math.min(y, rect.yMax))
            const distSq = (x - closestX) * (x - closestX) + (y - closestY) * (y - closestY)
            if (distSq < radius * radius) {
                return false
            }
        }
        return true
    }

    findSpawnLocation(): { x: number, y: number, z: number } {
        let x: number
        let y: number
        let z: number
        const maxAttempts = 5000
        for (let i = 0; i < maxAttempts; i++) {
            x = (Math.random() * 40 - 20) * Config.gridCellSize
            y = (Math.random() * 40 - 20) * Config.gridCellSize
            z = (Math.floor(Math.random() * this.stories.length))
            if (this.isValidSpawnLocation(x, y, z)) {
                return { x, y, z }
            }
        }
        // Fallback if no valid location found after max attempts
        return { x: 0, y: 0, z: 0 }
    }

    spawnPlayer(player: Player) {
        // Collect spawn areas from all stories
        const allSpawnAreas: { spawn: SpawnArea, storyIndex: number }[] = []

        for (let i = 0; i < this.stories.length; i++) {
            const story = this.stories[i]
            // Choose a spawn area in of the player's preferred name. Can only choose spawn in non arcade modes.
            const spawnAreas = this.winCondition != 'FFA' && player.team == 'team1' &&
                story!.spawnAreas.some(sa => sa.siteGroup == player.chosenSpawn)
                ? story!.spawnAreas.filter(sa => sa.siteGroup === player.chosenSpawn)
                : story!.spawnAreas
            if (Array.isArray(spawnAreas)) {
                for (const spawn of spawnAreas) {
                    allSpawnAreas.push({ spawn, storyIndex: i })
                }
            }
        }

        player.chosenSpawn = ''

        if (allSpawnAreas.length === 0) {
            console.warn(
                `No spawn areas found for player ${player.id}`
            )
            return
        }

        shuffleArray(allSpawnAreas)

        const spawnData = allSpawnAreas.find(
            (sl: { spawn: SpawnArea, storyIndex: number }) => {
                if (this.winCondition == 'bomb') {
                    // Check if spawn is for this player's team or 'any'
                    const teamMatch = sl.spawn.team === player.team || sl.spawn.team === 'any'
                    // For team2, also check siteGroup matches
                    const siteMatch = player.team === 'team1' || (sl.spawn.siteGroup === this.currentSiteGroup)
                    return teamMatch && siteMatch
                } else if ((this.winCondition == 'LMS' || this.winCondition == 'FFA') && sl.spawn.team == 'team2') {
                    return true
                }
            }
        )

        if (spawnData) {
            const spawn = spawnData.spawn
            const angle = Math.random() * 2 * Math.PI
            const playerRadius = 50
            const maxDistanceFromCenter = Math.max(0, spawn.radius - playerRadius)
            const distance = Math.random() * maxDistanceFromCenter

            player.x =
                spawn.centerX +
                distance * Math.cos(angle)

            player.y =
                spawn.centerY +
                distance * Math.sin(angle)

            player.z = spawnData.storyIndex
        } else {
            console.error(`No spawn found for player ${player.id} (team: ${player.team}, currentSiteGroup: ${this.currentSiteGroup}.`)
        }
    }

    /*
     :::::::: ::::::::::: :::     ::::::::: :::::::::::
    :+:    :+:    :+:   :+: :+:   :+:    :+:    :+:
    +:+           +:+  +:+   +:+  +:+    +:+    +:+
    +#++:++#++    +#+ +#++:++#++: +#++:++#:     +#+
           +#+    +#+ +#+     +#+ +#+    +#+    +#+
    #+#    #+#    #+# #+#     #+# #+#    #+#    #+#
     ########     ### ###     ### ###    ###    ###
    */
    start() {
        this.players.forEach(p => { this.initPlayer(p) })

        if (this.winCondition == 'bomb') this.team1[0]!.hasDefuser = true
        this.loadMap('clubhouse2') //! Change this later

        this.roundTransition = true

        // Send initial game state to all players
        this.players.forEach(p => {
            p.socket.emit('redirect', '/game')
            p.socket.emit('started')
            p.socket.emit('gameState', this.serializeFor(p))
        })

        this.roundTransitionTimeout = setTimeout(() => {
            this.roundTransition = false
            clearTimeout(this.roundTransitionTimeout!)
            this.roundTransitionTimeout = null
            this.chooseSite()

            this.resetPlayers()

            this.players.forEach(p => {
                this.spawnPlayer(p)
                p.socket.emit('gameState', this.serializeFor(p))
            })

            if (this.winCondition == 'bomb') this.team1[0]!.hasDefuser = true

            this.beginStateLoop()

        }, this.roundTransitionTime)
    }

    chooseSite() {
        let siteVotes: number[] = []
        for (let site of this.mapInfo.sites) {
            siteVotes.push(0)
        }

        for (let player of this.team2) {
            if (player.chosenSpawn && this.mapInfo.sites.includes(player.chosenSpawn)) {
                siteVotes[this.mapInfo.sites.indexOf(player.chosenSpawn)]! ++
            }
        }

        let largest = Math.max(...siteVotes)
        let sites = this.mapInfo.sites
        if (siteVotes.every(g => g === 0)) sites = shuffleArray(sites)
        this.currentSiteGroup = this.mapInfo.sites[siteVotes.indexOf(largest)]!
    }

    /*
    :::        ::::::::      :::     :::::::::       ::::    ::::      :::     :::::::::
    :+:       :+:    :+:   :+: :+:   :+:    :+:      +:+:+: :+:+:+   :+: :+:   :+:    :+:
    +:+       +:+    +:+  +:+   +:+  +:+    +:+      +:+ +:+:+ +:+  +:+   +:+  +:+    +:+
    +#+       +#+    +:+ +#++:++#++: +#+    +:+      +#+  +:+  +#+ +#++:++#++: +#++:++#+
    +#+       +#+    +#+ +#+     +#+ +#+    +#+      +#+       +#+ +#+     +#+ +#+
    #+#       #+#    #+# #+#     #+# #+#    #+#      #+#       #+# #+#     #+# #+#
    ########## ########  ###     ### #########       ###       ### ###     ### ###
    */
    loadMap(name: string): void {
        try {
            const mapsDir = path.join(process.cwd(), 'maps')
            const filePath = path.join(mapsDir, name)

            if (!fs.existsSync(filePath)) {
                const alt = filePath + '.json'

                if (fs.existsSync(alt)) {
                    return this.loadMap(name + '.json')
                }

                console.warn(`Map file not found: ${filePath}`)
                return
            }

            this.players.forEach(p => p.receivedMap = false)

            const raw = fs.readFileSync(filePath, 'utf8')
            const map = JSON.parse(raw)

            this.mapInfo = map.mapInfo

            // IMPORTANT
            this.stories = map.stories

            // Clear bullets once per map load
            this.bullets = []

            for (let story of this.stories) {
                story.walls = (story.walls ?? []).map((w: any) =>
                    new Wall(
                        w.x1,
                        w.y1,
                        w.x2,
                        w.y2,
                        !!w.destructible,
                        w.seeThrough ?? false,
                        w.color
                    )
                )

                story.bombs = (story.bombs ?? []).map((b: any) =>
                    new Bomb(
                        b.x,
                        b.y,
                        b.name,
                        b.siteGroup
                    )
                )

                story.floorAreas = (story.floorAreas ?? []).map((f: any) =>
                    new FloorArea(
                        f.x1,
                        f.y1,
                        f.x2,
                        f.y2,
                        f.color
                    )
                )

                story.defuseAreas = Array.isArray(story.defuseAreas)
                    ? story.defuseAreas
                    : []
            }
        }
        catch (e) {
            console.error('Failed to load map', e)
        }
    }

    /*
     ::::::::  :::::::::: :::::::::  :::::::::::     :::     :::        ::::::::::: ::::::::: ::::::::::
    :+:    :+: :+:        :+:    :+:     :+:       :+: :+:   :+:            :+:          :+:  :+:
    +:+        +:+        +:+    +:+     +:+      +:+   +:+  +:+            +:+         +:+   +:+
    +#++:++#++ +#++:++#   +#++:++#:      +#+     +#++:++#++: +#+            +#+        +#+    +#++:++#
           +#+ +#+        +#+    +#+     +#+     +#+     +#+ +#+            +#+       +#+     +#+
    #+#    #+# #+#        #+#    #+#     #+#     #+#     #+# #+#            #+#      #+#      #+#
     ########  ########## ###    ### ########### ###     ### ########## ########### ######### ##########
    */
    // Per-player serialization: only include players with line of sight
    serializeFor(player: Player): GameState {
        // Only show players with line of sight
        const visiblePlayers = this.players.filter(target =>
            target === player ||
            (
                target.inGame &&
                target.z === player.viewingZ &&
                hasLineOfSight(
                    player,
                    target,
                    this.stories[player.viewingZ!]!.walls.filter(w => !w.seeThrough)
                ) &&
                !target.inSmoke &&
                !player.inSmoke
            ) ||
            (
                this.winCondition !== 'FFA' &&
                target.team === player.team
            )
        ).map(p => p.serialize())

        const players = this.players.map(p => {
            let foo = p.serializeGameInfo()
            if (player.team === foo.team) {
                foo.operator = p.operator?.name || ''
                foo.spawn = p.chosenSpawn
            }
            return foo
        })

        // Only show bullets with line of sight
        const visibleBullets = player.inSmoke ? [] : this.bullets.filter(bullet => bullet.z === player.z &&
            hasLineOfSightToBullet(player, bullet, this.stories[player.viewingZ!]!.walls.filter(w => !w.seeThrough))
        ).map(b => b.serialize())

        const defuserInSmoke = this.effects.some(effect =>
            effect.type === 'smoke' &&
            effect.z === this.defuserZ &&
            Math.hypot(effect.x - this.defuserX, effect.y - this.defuserY) < effect.radius
        )

        const canSeeDefuser = (
            this.defuserZ === player.viewingZ &&
            ((
                player.inGame &&
                !player.inSmoke &&
                hasLineOfSight(player, { x: this.defuserX, y: this.defuserY, z: this.defuserZ }, this.stories[player.viewingZ]!.walls) &&
                !defuserInSmoke
            )
                || player.team == 'team1'
            )
        )

        const visibleObjects = this.physicsObjects.filter(object =>
            hasLineOfSight(player, { x: object.x, y: object.y, z: object.floor }, this.stories[player.viewingZ]!.walls) &&
            !player.inSmoke &&
            !this.effects.some(effect =>
                effect.type === 'smoke' &&
                effect.z === object.floor &&
                Math.hypot(effect.x - object.x, effect.y - object.y) < effect.radius
            )
        ).map(object => (object.serialize()))

        return {
            creator: this.creator,
            timeCreated: this.timeCreated,

            id: this.id,
            physicsObjects: visibleObjects,
            effects: this.effects.map(e => (e.serialize())),
            defuserDropped: canSeeDefuser ? this.defuserDropped : false,
            defuserX: canSeeDefuser ? this.defuserX : 0,
            defuserY: canSeeDefuser ? this.defuserY : 0,
            defuserZ: canSeeDefuser ? this.defuserZ : -1,
            defusing: this.defusing,
            disablingDefuser: this.disablingDefuser,
            defuserPlanted: this.defuserPlanted,
            waiting: this.waiting,
            players: visiblePlayers,
            playersInfo: players,
            bullets: visibleBullets,
            stories: !player.receivedMap ? this.stories.map(s => ({ ...s, bombs: s.bombs.filter(b => b.siteGroup == this.currentSiteGroup) })) : [],
            winner: this.winner?.serialize() || null,
            team1Points: this.team1Points,
            team2Points: this.team2Points,
            roundsCompleted: this.roundsCompleted,
            roundNumber: this.roundNumber,
            roundWinner: this.roundWinner,
            roundTransition: this.roundTransition,
            teamSwitchRequests: [...this.teamSwitchRequests]
                .map(id => this.players.find(p => p.id == id))
                .filter((p): p is Player => p != undefined)
                .map(p => ({ id: p.id, username: p.username })),
            teamsSwitched: this.teamsSwitched,
            winCondition: this.winCondition,
            mapInfo: this.mapInfo,
            availableOperators: availableOperators
        }
    }

    basicInfo() {
        return {
            id: this.id,
            winCondition: this.winCondition,
            mode: this.mode,
            playerCount: this.players.length,
            creator: this.creator,
            timeCreated: this.timeCreated
        }
    }
}

/*
::::::::::: ::::    ::: ::::::::::: :::::::::: :::::::::   ::::::::  :::::::::: :::::::: :::::::::::
    :+:     :+:+:   :+:     :+:     :+:        :+:    :+: :+:    :+: :+:       :+:    :+:    :+:
    +:+     :+:+:+  +:+     +:+     +:+        +:+    +:+ +:+        +:+       +:+           +:+
    +#+     +#+ +:+ +#+     +#+     +#++:++#   +#++:++#:  +#++:++#++ +#++:++#  +#+           +#+
    +#+     +#+  +#+#+#     +#+     +#+        +#+    +#+        +#+ +#+       +#+           +#+
    #+#     #+#   #+#+#     #+#     #+#        #+#    #+# #+#    #+# #+#       #+#    #+#    #+#
########### ###    ####     ###     ########## ###    ###  ########  ########## ########     ###
*/

function rectangleIntersectsFloorAreas(
    left: number,
    top: number,
    right: number,
    bottom: number,
    floorAreas: FloorArea[]
): boolean {
    return floorAreas.some(floorArea => {
        const xMin = floorArea.x1 * Config.gridCellSize
        const xMax = (floorArea.x2 + 1) * Config.gridCellSize
        const yMin = floorArea.y1 * Config.gridCellSize
        const yMax = (floorArea.y2 + 1) * Config.gridCellSize

        return left <= xMax && right >= xMin &&
            top <= yMax && bottom >= yMin
    })
}

// Returns true if player has line of sight to any part of the bullet's segment
function hasLineOfSightToBullet(player: Player, bullet: Bullet, walls: Wall[]): boolean {
    if (player.x == null || player.y == null) return false;
    const px = player.x, py = player.y;
    // Bullet segment
    const seg = bullet.toSegment();
    // Check if any wall blocks the ray from player to any point on the bullet segment
    // We'll check the endpoints and the midpoint for simplicity
    const points = [
        { x: seg.x1, y: seg.y1 },
        { x: seg.x2, y: seg.y2 },
        { x: (seg.x1 + seg.x2) / 2, y: (seg.y1 + seg.y2) / 2 }
    ];
    for (const pt of points) {
        let blocked = false;
        for (const wall of walls) {
            const rect = wall.toRectangle();
            if (segmentIntersectsRect({ x1: px, y1: py, x2: pt.x, y2: pt.y }, rect)) {
                blocked = true;
                break;
            }
        }
        if (!blocked) return true;
    }
    return false;
}

// Returns true if there is line of sight from playerA to playerB (ray hits any part of playerB's circle, not just center)
function hasLineOfSight(playerA: Player, playerB: any, walls: Wall[]): boolean {
    if (playerA === playerB) return true;
    if (playerA.viewingX == null || playerA.viewingY == null || playerB.x == null || playerB.y == null) return false;
    const ax = playerA.viewingX, ay = playerA.viewingY;
    const bx = playerB.x, by = playerB.y;
    const radius = 50; // Player radius
    // Cast a ray from A to B, check if it hits the circle of B (not just center)
    // If any wall blocks the ray before it hits the circle, return false
    // Ray: (ax,ay) to (bx,by)
    // 1. Check if any wall blocks the ray
    for (const wall of walls) {
        const rect = wall.toRectangle();
        if (segmentIntersectsRect({ x1: ax, y1: ay, x2: bx, y2: by }, rect)) {
            return false;
        }
    }
    // 2. Check if the ray hits the circle (playerB)
    return rayIntersectsCircle(ax, ay, bx, by, bx, by, radius);
}

// Returns true if a segment intersects a rectangle
export function segmentIntersectsRect(seg: { x1: number, y1: number, x2: number, y2: number }, rect: { xMin: number, yMin: number, xMax: number, yMax: number }) {
    // Check if either endpoint is inside the rectangle
    if (
        (seg.x1 >= rect.xMin && seg.x1 <= rect.xMax && seg.y1 >= rect.yMin && seg.y1 <= rect.yMax) ||
        (seg.x2 >= rect.xMin && seg.x2 <= rect.xMax && seg.y2 >= rect.yMin && seg.y2 <= rect.yMax)
    ) {
        return true;
    }
    // Check intersection with each rectangle edge
    const edges = [
        { x1: rect.xMin, y1: rect.yMin, x2: rect.xMax, y2: rect.yMin }, // top
        { x1: rect.xMax, y1: rect.yMin, x2: rect.xMax, y2: rect.yMax }, // right
        { x1: rect.xMax, y1: rect.yMax, x2: rect.xMin, y2: rect.yMax }, // bottom
        { x1: rect.xMin, y1: rect.yMax, x2: rect.xMin, y2: rect.yMin }, // left
    ];
    for (const edge of edges) {
        if (segmentsIntersect(seg, edge)) return true;
    }
    return false;
}

// Returns true if two segments intersect
function segmentsIntersect(a: { x1: number, y1: number, x2: number, y2: number }, b: { x1: number, y1: number, x2: number, y2: number }) {
    function orientation(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) {
        const value = (y2 - y1) * (x3 - x2) - (x2 - x1) * (y3 - y2);
        if (value === 0) return 0;
        return value > 0 ? 1 : 2;
    }
    function onSegment(x1: number, y1: number, x2: number, y2: number, x: number, y: number) {
        return x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
    }
    const o1 = orientation(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1);
    const o2 = orientation(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2);
    const o3 = orientation(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1);
    const o4 = orientation(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2);
    if (o1 !== o2 && o3 !== o4) return true;
    if (o1 === 0 && onSegment(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1)) return true;
    if (o2 === 0 && onSegment(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2)) return true;
    if (o3 === 0 && onSegment(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1)) return true;
    if (o4 === 0 && onSegment(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2)) return true;
    return false;
}

// Returns true if a ray from (x1,y1) to (x2,y2) hits a circle at (cx,cy) with radius r
function rayIntersectsCircle(x1: number, y1: number, x2: number, y2: number, cx: number, cy: number, r: number): boolean {
    // Vector from x1,y1 to x2,y2
    const dx = x2 - x1;
    const dy = y2 - y1;
    // Vector from x1,y1 to circle center
    const fx = cx - x1;
    const fy = cy - y1;
    // Project center onto ray
    const t = (fx * dx + fy * dy) / (dx * dx + dy * dy);
    // Clamp t to [0,1] (segment)
    const tClamped = Math.max(0, Math.min(1, t));
    // Closest point on segment
    const closestX = x1 + tClamped * dx;
    const closestY = y1 + tClamped * dy;
    // Distance to circle center
    const distSq = (closestX - cx) * (closestX - cx) + (closestY - cy) * (closestY - cy);
    return distSq <= r * r;
}

export function findMatch(mode: number, winCondition: WinConditions): Match {
    // Find a match that isn't full and is the right kind and is still waiting to start
    let foo = matches.find(m => {
        if (m.mode != mode || m.winCondition != winCondition) return false
        if (!m.waiting && m.winCondition != 'FFA') return false

        const capacity = m.winCondition == 'FFA' ? m.mode : m.mode * 2
        return m.players.length < capacity
    })

    if (!foo) foo = new Match(mode, winCondition) // Make a new match if none found
    return foo
}

function shuffleArray(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
        // Pick a random index from 0 to i
        const j = Math.floor(Math.random() * (i + 1));

        // Swap elements array[i] and array[j]
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}