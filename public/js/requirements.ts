import type { Socket } from 'socket.io-client'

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
    let id = Math.floor(Math.random() * 1000000)
    setCookie('id', id, 365)
    socket.emit('auth', id)
  } else {
    socket.emit('auth', getCookie('id'))
  }
})

socket.on('redirect', (url) => {
  window.location.href = url
})

export let me = null

socket.on('you', (data) => {
  me = data
})

socket.on('prompt', (p, id) => {
  let response = prompt(p)
  socket.emit('response', response, id)
})