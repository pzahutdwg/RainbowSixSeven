import { canvas, MainCamera } from "./main.js"
import { me, socket } from "./requirements.js"

let keys: Record<string, boolean> = {}

document.addEventListener('keydown', (e) => {
    if (keys[e.key]) return
    e.preventDefault()
    keys[e.key] = true
    console.log('Sending update input event.')
    socket.emit('updateInput', keys)
})

document.addEventListener('keyup', (e) => {
    if (!keys[e.key]) return
    e.preventDefault()
    keys[e.key] = false
    console.log('Sending update input event.')
    socket.emit('updateInput', keys)
})

let leftMouseDown = false

document.addEventListener('mousedown', (e) => {
    e.preventDefault()
    const aimDir = Math.atan2(e.clientY - canvas.height / 2, e.clientX - canvas.width / 2)
    socket.emit('mousedown', { button: e.button, direction: aimDir })
    console.log('Emitting mousedown event')
    leftMouseDown = true
})

document.addEventListener('mouseup', (e) => {
    e.preventDefault()
    const aimDir = Math.atan2(e.clientY - canvas.height / 2, e.clientX - canvas.width / 2)
    socket.emit('mouseup', { button: e.button, direction: aimDir })
    leftMouseDown = false
})

document.addEventListener('mousemove', (e) => {
    const aimDir = Math.atan2(e.clientY - canvas.height / 2, e.clientX - canvas.width / 2)
    socket.emit('mousemove', { direction: aimDir })
})

export let keybinds: Record<string, string> = {
    aim: 'q',
    grenade: 'g'
}

export default function getKey(key: string): boolean { // Can use something like getKey('q') or getKey('aim')
    return !!keys[key] || (keybinds[key] !== undefined && !!keys[keybinds[key]]);
}