import type { Socket } from 'socket.io-client'
import SerializedPlayer from '../../shared/serializedPlayer.js';

export function setCookie(cname: string, cvalue: any, exdays: number) {
  const d = new Date();
  d.setTime(d.getTime() + (exdays * 24 * 60 * 60 * 1000));
  let expires = "expires=" + d.toUTCString();
  document.cookie = cname + "=" + cvalue + ";" + expires + ";path=/";
}

export function getCookie(cname: string) {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(document.cookie);
  let ca = decodedCookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];

    while (c && c.charAt(0) == ' ') {
      c = c.substring(1);
    }

    if (c && c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

declare const io: () => Socket
export const socket = io()

socket.on('auth', () => {
  if (!getCookie('id')) {
    let id = Math.floor(Math.random() * 1000000) + 1
    setCookie('id', id, 365)
    socket.emit('auth', id)
  } else {
    const id = Number(getCookie('id'))
    if (!Number.isInteger(id) || id < 1) {
      socket.disconnect()
      return
    }
    socket.emit('auth', id)
  }
})

socket.on('redirect', (url) => {
  window.location.href = url
})

export let me: SerializedPlayer

socket.on('you', (data: SerializedPlayer) => {
  me = data
})

socket.on('prompt', (p, id) => {
  let response = prompt(p)
  socket.emit('response', response, id)
})

let pingSent = 0
let ping = 0

setInterval(() => {
  socket.emit('ping')
  pingSent = new Date().getTime()
}, 1000)

socket.on('ping', () => {
  ping = Date.now() - pingSent
  console.log(`${ping}ms ping`)
})
