import { socket } from './requirements.js'

const submitPayment = document.getElementById('submitPayment') as HTMLButtonElement

socket.once('you', () => {
    submitPayment.disabled = false
    submitPayment.textContent = 'Pay and queue'
})
