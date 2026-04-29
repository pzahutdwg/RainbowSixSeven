import { socket } from "./requirements.js"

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

export let keybinds: Record<string, string> = {
    aim: 'q',
    grenade: 'g'
}

export default function getKey(key: string): boolean { // Can use something like getKey('q') or getKey('aim')
    return !!keys[key] || (keybinds[key] !== undefined && !!keys[keybinds[key]]);
}