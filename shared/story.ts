import Bomb from "../src/bomb.js"
import FloorArea from "../src/floorArea.js"
import { DefuseArea, SpawnArea } from "../src/map.js"
import FloorLink from "./floorLink.js"
import Wall from "./wall.js"

export default interface Story {
    walls: Wall[]
    floorAreas: FloorArea[]
    bombs: Bomb[]
    spawnAreas: SpawnArea[]
    defuseAreas: DefuseArea[]
    floorLinks: FloorLink[]
}