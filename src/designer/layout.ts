// Where each rose sits, shared by the 3D view and the flat drawing.
export const DOME_R = 1.25

export type Rose = {
  x: number
  y: number
  /** height on the dome, 0 to 1 */
  lift: number
  size: number
  tile: number
  roll: number
  second: boolean
  /** a deeper rose that only fills the gaps */
  filler: boolean
}

export function noise(n: number): number {
  const v = Math.sin(n * 91.7 + 4.1) * 4375.85
  return v - Math.floor(v)
}

// One rose in the middle, then rings, so there is never a hole in the centre.
function rings(count: number): number[] {
  if (count <= 3) return [0, count]
  let m = 1
  while (1 + 3 * m * (m + 1) < count) m++
  const total = (m * (m + 1)) / 2
  const out = [1]
  let used = 0
  for (let k = 1; k <= m; k++) {
    const n = k === m ? count - 1 - used : Math.round(((count - 1) * k) / total)
    out.push(n)
    used += n
  }
  return out
}

export function roseLayout(count: number, radius: number, twoColours: boolean): Rose[] {
  const size = Math.min(0.72, (radius * 1.36) / Math.sqrt(count + 0.7))
  const perRing = rings(count)
  const last = perRing.length - 1
  const edge = Math.max(0, radius - size * 0.78)
  const roses: Rose[] = []
  let index = 0
  perRing.forEach((inRing, k) => {
    const d = last ? (k / last) * edge : 0
    for (let i = 0; i < inRing; i++) {
      const a = (i / inRing) * Math.PI * 2 + k * 1.9 + 0.75 + (noise(index) - 0.5) * 0.16
      const rr = d * (0.95 + noise(index + 9) * 0.1)
      roses.push({
        x: Math.cos(a) * rr,
        y: Math.sin(a) * rr,
        lift: Math.sqrt(Math.max(0, 1 - (rr / radius) ** 2)),
        size: size * (k === 0 ? 1.06 : 0.93 + noise(index + 3) * 0.13),
        tile: (i + k * 2 + 0) % 4,
        roll: (noise(index + 5) - 0.5) * 2.4 + (index % 2) * Math.PI,
        second: twoColours && (index * 7 + 3) % 10 < 4,
        filler: false,
      })
      index++
    }
  })
  // Deeper roses between the outer ones close the gaps.
  const outer = perRing[last]
  if (outer > 2) {
    for (let i = 0; i < outer; i++) {
      const a = ((i + 0.5) / outer) * Math.PI * 2 + last * 1.9 + 0.75
      const rr = edge * 0.86
      roses.push({
        x: Math.cos(a) * rr,
        y: Math.sin(a) * rr,
        lift: Math.sqrt(Math.max(0, 1 - (rr / radius) ** 2)) - 0.34,
        size: size * 0.86,
        tile: (i + 1) % 4,
        roll: noise(i + 70) * Math.PI * 2,
        second: twoColours && i % 3 === 0,
        filler: true,
      })
    }
  }
  return roses
}
