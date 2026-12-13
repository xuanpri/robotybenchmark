import { OrthographicCamera, PerspectiveCamera } from 'three'

export const panoramaProfiles = {
  baseline: { width: 640, height: 360, fov: 43, position: [23, 32.5, 37], target: [0, 1.55, -3] },
  readability: { width: 1280, height: 720, viewHeight: 23.5, position: [-.9, 24.75, 35], target: [-.9, 3.8, -4.5] },
} as const

export type PanoramaProfile = keyof typeof panoramaProfiles

export function createPanoramaCamera(profile: PanoramaProfile) {
  const settings = panoramaProfiles[profile]
  const aspect = settings.width / settings.height
  const camera = 'fov' in settings
    ? new PerspectiveCamera(settings.fov, aspect, .10, 140)
    : new OrthographicCamera(-settings.viewHeight * aspect / 2, settings.viewHeight * aspect / 2,
      settings.viewHeight / 2, -settings.viewHeight / 2, .10, 140)
  const [x, y, z] = settings.position
  const [targetX, targetY, targetZ] = settings.target
  camera.position.set(x, y, z)
  camera.lookAt(targetX, targetY, targetZ)
  camera.updateMatrixWorld()
  return camera
}
