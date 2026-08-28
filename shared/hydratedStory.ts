import Bomb from "../public/js/bomb.js"
import FloorArea from "../public/js/floorArea.js"
import { DefuseArea, SpawnArea } from "../src/map.js"
import Wall from "../public/js/wall.js"
import FloorLink from "./floorLink.js"

export default interface HydratedStory {
    walls: Wall[]
    floorAreas: FloorArea[]
    bombs: Bomb[]
    spawnAreas: SpawnArea[]
    defuseAreas: DefuseArea[]
    floorLinks: FloorLink[]
}