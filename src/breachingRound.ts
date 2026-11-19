import Bullet from "./bullet.js";
import M120_CREM from "./m120Crem.js";
import Player from "./player.js";

export default class BreachingRound extends Bullet {
    private stopped = false;
    private wallImpactTime: number | null = null;
    private detonated = false;
    private readonly gun: M120_CREM;

    constructor(x: number, y: number, z: number, direction: number, owner: Player, fromGun: M120_CREM) {
        super(x, y, z, direction, 900, 50, 50, 9999999, owner, fromGun)
        this.gun = fromGun;
    }

    override update(): void {
        if (this.detonated) return;

        if (this.wallImpactTime !== null) {
            if (Date.now() - this.wallImpactTime >= 2000) this.detonate();
            return;
        }

        if (!this.stopped) super.update();
    }

    hitPlayer(player: Player): void {
        if (this.stopped || this.wallImpactTime !== null || this.detonated) return;

        this.stopped = true;
        (player as unknown as { takeDamage?: (damage: number) => void }).takeDamage?.(50);
    }

    hitWall(): void {
        if (this.stopped || this.wallImpactTime !== null || this.detonated) return;

        this.stopped = true;
        this.wallImpactTime = Date.now();
    }

    private detonate(): void {
        if (this.detonated) return;

        this.detonated = true;
        (this.gun as unknown as { explode?: (x: number, y: number, z: number) => void }).explode?.(
            (this as unknown as { x: number }).x,
            (this as unknown as { y: number }).y,
            (this as unknown as { z: number }).z,
        );
    }
}