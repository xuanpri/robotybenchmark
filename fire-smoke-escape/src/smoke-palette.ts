export const ppmStops = [0, 60, 120, 180, 240, 300, 360, 420] as const
const colors = [
  [26, 49, 74], [31, 83, 110], [35, 125, 136], [73, 162, 143],
  [155, 182, 114], [232, 180, 99], [234, 116, 76], [217, 62, 90],
] as const

export function smokeRgb(ppm: number) {
  const index = Math.min(colors.length - 2, Math.floor(Math.max(0, ppm) / 60))
  const mix = Math.max(0, Math.min(1, (ppm - ppmStops[index]) / 60))
  return colors[index].map((color, channel) => Math.round(color + mix * (colors[index + 1][channel] - color)))
}

export function smokeCss(ppm: number) {
  return `rgb(${smokeRgb(ppm).join(',')})`
}

export function drawLocalSmoke(context: CanvasRenderingContext2D, x: number, y: number, ppm: number) {
  const label = `LOCAL SMOKE  ${ppm} PPM`
  context.save()
  context.font = '700 14px ui-monospace, monospace'
  context.fillStyle = 'rgba(17,26,31,.92)'
  context.fillRect(x, y, context.measureText(label).width + 43, 33)
  context.fillStyle = smokeCss(ppm)
  context.fillRect(x + 9, y + 8, 17, 17)
  context.strokeStyle = '#cbd5cb'
  context.strokeRect(x + 8.5, y + 7.5, 18, 18)
  context.fillStyle = '#edf3ee'
  context.textBaseline = 'middle'
  context.textAlign = 'left'
  context.fillText(label, x + 34, y + 16.5)
  context.restore()
}
