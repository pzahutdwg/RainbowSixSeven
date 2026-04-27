import { socket } from "./requirements.js"

let keys: Record<string, boolean> = {}

document.addEventListener('keydown', (e) => {
    e.preventDefault()
    keys[e.key] = true
    socket.emit('updateInput', keys)
})

document.addEventListener('keyup', (e) => {
    e.preventDefault()
    keys[e.key] = false
    socket.emit('updateInput', keys)
})

export let keybinds: Record<string, string> = {
    aim: 'q',
    grenade: 'g'
}

export default function getKey(key: string): boolean { // Can use something like getKey('q') or getKey('aim')
    return !!keys[key] || (keybinds[key] !== undefined && !!keys[keybinds[key]]);
}