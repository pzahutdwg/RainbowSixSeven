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

document.addEventListener('mousedown', (e) => {
    e.preventDefault()
    socket.emit('mousedown', { button: e.button, x: e.clientX, y: e.clientY })
    console.log('Emitting mousedown event')
})

document.addEventListener('mouseup', (e) => {
    e.preventDefault()
    socket.emit('mouseup', { button: e.button, x: e.clientX, y: e.clientY })
})

export let keybinds: Record<string, string> = {
    aim: 'q',
    grenade: 'g'
}

export default function getKey(key: string): boolean { // Can use something like getKey('q') or getKey('aim')
    return !!keys[key] || (keybinds[key] !== undefined && !!keys[keybinds[key]]);
}