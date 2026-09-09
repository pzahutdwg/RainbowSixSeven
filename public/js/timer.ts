export default class Timer {
    time: number
    interval: number

    intervalObject: NodeJS.Timeout | null

    constructor(time: number, interval: number) {
        this.time = time
        this.interval = interval

        this.intervalObject = setInterval(() => {
            this.time -= this.interval / 1000
            if (time <= 0) {
                this.time = 0
                clearInterval(this.intervalObject!)
                this.intervalObject = null
            }
        }, this.interval)
    }
}