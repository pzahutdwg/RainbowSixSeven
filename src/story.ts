import FloorLink from "../shared/floorLink.js"
import Bomb from "./bomb.js"
import FloorArea from "./floorArea.js"
import { DefuseArea, SpawnArea } from "./map.js"
import Wall from "./wall.js"

export default interface HydratedStory {
    walls: Wall[]
    floorAreas: FloorArea[]
    bombs: Bomb[]
    spawnAreas: SpawnArea[]
    defuseAreas: DefuseArea[]
    floorLinks: FloorLink[]
}