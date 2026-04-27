import { socket } from './requirements.js'

document.getElementById('1v1')?.addEventListener('click', () => {
    socket.emit('queue1v1')
})

socket.on('started', () => window.location.href = '/game')