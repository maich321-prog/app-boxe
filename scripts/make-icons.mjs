// Génère les icônes de l'app (PNG + SVG) sans dépendance : node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [0x12, 0x14, 0x18]
const RED = [0xe7, 0x4c, 0x3c]

// Rectangle arrondi (coordonnées en 0..1).
const rr = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  const cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

// Lettre « B » dans la boîte (bx0..bx1, by0..by1).
const letterB = (x, y) => {
  const [x0, x1, y0, y1] = [0.39, 0.61, 0.33, 0.67]
  const w = x1 - x0
  const h = y1 - y0
  const t = w * 0.28
  const mid = y0 + h / 2
  const outer =
    (x >= x0 && x <= x0 + w * 0.5 && y >= y0 && y <= y1) ||
    rr(x, y, x0, y0, x1, mid + h * 0.02, w * 0.34) ||
    rr(x, y, x0, mid - h * 0.02, x1, y1, w * 0.34)
  const hole =
    rr(x, y, x0 + t, y0 + t, x1 - t * 0.9, mid - t * 0.35, w * 0.08) ||
    rr(x, y, x0 + t, mid + t * 0.35, x1 - t * 0.9, y1 - t, w * 0.08)
  return outer && !hole
}

// Couleur au point (x, y) ; fond plein (pas de coins transparents : OK pour maskable).
const color = (x, y) => {
  if (rr(x, y, 0.2, 0.2, 0.8, 0.8, 0.14)) return letterB(x, y) ? BG : RED
  return BG
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

const png = (size) => {
  const SS = 3
  const raw = Buffer.alloc((size * 3 + 1) * size)
  let p = 0
  for (let j = 0; j < size; j++) {
    raw[p++] = 0
    for (let i = 0; i < size; i++) {
      const acc = [0, 0, 0]
      for (let sj = 0; sj < SS; sj++)
        for (let si = 0; si < SS; si++) {
          const c = color((i + (si + 0.5) / SS) / size, (j + (sj + 0.5) / SS) / size)
          acc[0] += c[0]
          acc[1] += c[1]
          acc[2] += c[2]
        }
      for (const v of acc) raw[p++] = Math.round(v / (SS * SS))
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const out = (name, data) => writeFileSync(new URL(`../public/${name}`, import.meta.url), data)
out('icon-192.png', png(192))
out('icon-512.png', png(512))
out('icon-maskable-512.png', png(512))
out('apple-touch-icon.png', png(180))

out(
  'favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#121418"/><rect x="12.8" y="12.8" width="38.4" height="38.4" rx="9" fill="#e74c3c"/><path fill="#121418" fill-rule="evenodd" d="M25 21h8.5c3.6 0 5.8 2 5.8 5 0 2-1 3.4-2.6 4.1 2.2.6 3.6 2.3 3.6 4.8 0 3.4-2.6 5.6-6.4 5.6H25zm5.2 4.3v3.6h2.6c1.3 0 2-.7 2-1.8s-.7-1.8-2-1.8zm0 7.6v3.8h3c1.4 0 2.2-.8 2.2-1.9s-.8-1.9-2.2-1.9z"/></svg>\n`,
)
console.log('Icônes générées dans public/')
