import * as T from 'three'
import type { Layout } from './layout'
import { cellSmokePpm, fieldDetail } from './smoke-contours'
import { ppmStops, smokeRgb } from './smoke-palette'

const uniformsSource = /* glsl */ `
  varying vec3 smokeSurface;
  uniform sampler2D smokeField;
  uniform vec2 smokeArea;
  uniform float smokeCellSize;
  uniform vec3 smokeColors[8];

  vec3 smokeColor(float ppm) {
    float band = clamp(ppm / 60.0, 0.0, 7.0);
    int lower = int(min(floor(band), 6.0));
    return mix(smokeColors[lower], smokeColors[lower + 1], band - float(lower));
  }

  vec3 traceSmoke(vec3 surface) {
    vec3 ray = smokeSurface - cameraPosition;
    float distancePerSample = length(ray) / 18.0;
    vec3 scattering = vec3(0.0);
    float transmission = 1.0;
    for (int i = 0; i < 18; i++) {
      vec3 point = cameraPosition + ray * ((float(i) + 0.5) / 18.0);
      vec2 uv = (point.xz / smokeCellSize + 0.5) / smokeArea;
      vec4 entry = texture2D(smokeField, uv);
      if (entry.a < 0.5) continue;
      float ppm = dot(entry.rg, vec2(6528.0, 25.5));
      float absorbed = 1.0 - exp(-ppm * 0.00028 * distancePerSample);
      scattering += transmission * absorbed * smokeColor(ppm);
      transmission *= 1.0 - absorbed;
    }
    return surface * transmission + scattering;
  }
`

export function createSmokeVolume(layout: Layout, metersPerCell: number) {
  const columns = layout.grid[0].length
  const rows = layout.grid.length
  const width = columns * fieldDetail
  const height = rows * fieldDetail
  const pixels = new Uint8Array(width * height * 4)
  const texture = new T.DataTexture(pixels, width, height)
  const uniforms = {
    smokeField: { value: texture }, smokeArea: { value: new T.Vector2(columns, rows) },
    smokeCellSize: { value: metersPerCell },
    smokeColors: { value: ppmStops.map(ppm => {
      const [r, g, b] = smokeRgb(ppm)
      return new T.Vector3(r / 255, g / 255, b / 255)
    }) },
  }
  let lastField: ReadonlyMap<string, Float32Array> | undefined

  function paint(field: ReadonlyMap<string, Float32Array>) {
    if (lastField === field) return
    lastField = field
    for (const [cell, samples] of field) {
      const [x, z] = cell.split(',').map(Number)
      for (let j = 0; j < fieldDetail; j++) {
        for (let i = 0; i < fieldDetail; i++) {
          const encoded = Math.round(Math.min(6553.5, cellSmokePpm(samples, i, j)) * 10)
          const index = ((z * fieldDetail + j) * width + x * fieldDetail + i) * 4
          pixels.set([encoded >> 8, encoded & 255, 0, 255], index)
        }
      }
    }
    texture.needsUpdate = true
  }

  function material(base: T.Material) {
    base.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = 'varying vec3 smokeSurface;\n' + shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n smokeSurface = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      shader.fragmentShader = shader.fragmentShader.replace('void main()', uniformsSource + '\nvoid main()')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = traceSmoke(gl_FragColor.rgb);')
    }
    return base
  }

  return { paint, material, dispose: () => texture.dispose() }
}
