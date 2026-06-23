import Map from "./map.js";
import * as fs from "fs";
import * as path from "path";

export default function saveMap(map: Map) {
    const mapsDir = path.join(process.cwd(), "maps");
    if (!fs.existsSync(mapsDir)) {
        fs.mkdirSync(mapsDir, { recursive: true });
    }

    const filename = path.join(mapsDir, `${map.name || "map"}.json`);
    fs.writeFileSync(filename, JSON.stringify(map, null, 2));
}