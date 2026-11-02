import { canvas, MainCamera } from "./main.js"
import { me, socket } from "./requirements.js"

export let keys: Record<string, boolean> = {}
let mouseX = 0
let mouseY = 0

function sendInput() {
    socket.emit('updateInput', {
        keys,
        mouseX: mouseX - canvas.width / 2,
        mouseY: mouseY - canvas.height / 2,
        aimDir: aimDir
    })
}

document.addEventListener('keydown', (e) => {
    if (keys[e.key.toLowerCase()]) return
    keys[e.key.toLowerCase()] = true
    sendInput()
})

document.addEventListener('keyup', (e) => {
    if (!keys[e.key.toLowerCase()]) return
    keys[e.key.toLowerCase()] = false
    sendInput()
})

let leftMouseDown = false
let aimDir = 0

document.addEventListener('mousedown', (e) => {
    aimDir = Math.atan2(e.clientY - canvas.height / 2, e.clientX - canvas.width / 2)
    socket.emit('mousedown', { button: e.button, direction: aimDir })
    leftMouseDown = true
})

document.addEventListener('mouseup', (e) => {
    aimDir = Math.atan2(e.clientY - canvas.height / 2, e.clientX - canvas.width / 2)
    socket.emit('mouseup', { button: e.button, direction: aimDir })
    leftMouseDown = false
})

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX
    mouseY = e.clientY
    aimDir = Math.atan2(e.clientY - canvas.height / 2, e.clientX - canvas.width / 2)
    if (leftMouseDown) socket.emit('mousemove', { direction: aimDir })
})

export let keybinds: Record<string, string> = {
    aim: 'q',
    grenade: 'g'
}

export default function getKey(key: string): boolean { // Can use something like getKey('q') or getKey('aim')
    return !!keys[key] || (keybinds[key] !== undefined && !!keys[keybinds[key]]);
}