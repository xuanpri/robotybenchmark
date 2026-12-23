import { SceneManager } from '../../temporal-gate/src/rendering/scene-manager'
import type { RenderSnapshot } from '../../temporal-gate/src/core/simulator'

type Frame = Extract<RenderSnapshot, { mode: 'limited' }>
type Item = { view: Frame; tick: number; hidden: boolean; gate: Pick<Frame, 'gateRenderState' | 'openRatio'> }
export type Plan = { pairId: string; members: [Item[], Item[]] }

export function cameraAudit(host: HTMLElement) {
  const scene = new SceneManager(host)
  const cache = new Map<string, Promise<string>>()
  const geometry = new Map<number, ReturnType<SceneManager['auditSightlines']>>()
  const encoder = new TextEncoder()

  async function frame(snapshot: Frame, panorama = false) {
    if (snapshot.stage !== 'observe' || snapshot.travelProgress !== 0 || snapshot.result !== null) {
      throw new Error('Unsupported visual coverage outside stationary pre-commitment observations')
    }
    // captureFixed uses a fixed camera at age zero. SceneManager uses timeMs
    // only for the interactive human camera, never for either capture path.
    const key = JSON.stringify([panorama, { ...snapshot, timeMs: 0 }])
    let hash = cache.get(key)
    if (!hash) {
      const image = panorama ? scene.capturePanorama(snapshot) : scene.captureFixed(snapshot)
      hash = crypto.subtle.digest('SHA-256', encoder.encode(image)).then(buffer =>
        [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join(''))
      cache.set(key, hash)
    }
    return hash
  }

  return async (plan: Plan) => {
    const reasons = new Set<string>()
    const [a, b] = plan.members
    if (a.length !== b.length || a.length === 0) throw new Error('Incomplete visual plan')
    const observations = []
    let visibleDifference = false
    let hiddenFrames = 0
    let panoramaEvidence: [string, string] | null = null
    let hiddenFullDifference = false
    for (let i = 0; i < a.length; i++) {
      const left = a[i], right = b[i]
      if (left.tick !== right.tick || left.hidden !== right.hidden) throw new Error('Visual schedule mismatch')
      const progress = left.view.gateProgress
      let sightline = geometry.get(progress)
      if (!sightline) {
        sightline = scene.auditSightlines(progress)
        geometry.set(progress, sightline)
      }
      if (!sightline.roomOpenSightline || !sightline.roomShieldedSightline ||
          sightline.roomVisibleProbes !== sightline.totalBladeProbes) reasons.add('SHUTTER_SIGHTLINE_FAILED')
      const actual = await Promise.all([frame(left.view), frame(right.view)])
      if (!left.hidden) {
        if (left.view.glass === 'TRANSPARENT' && right.view.glass === 'TRANSPARENT' &&
            left.view.openRatio !== right.view.openRatio && actual[0] !== actual[1]) visibleDifference = true
        observations.push({ tick: left.tick, hidden: false, limited: actual })
        continue
      }
      hiddenFrames++
      // Render the real aperture and indicator through the opaque shutter.
      // This bypasses logical masking and detects a physical aperture cue,
      // a shadow, light transport or another pixel leak.
      const forced = await Promise.all([frame({ ...left.view, ...left.gate }), frame({ ...right.view, ...right.gate })])
      if (left.view.glass !== 'OPAQUE' || right.view.glass !== 'OPAQUE' || actual[0] !== actual[1]) {
        reasons.add('LIMITED_PIXEL_MISMATCH')
      }
      if (forced[0] !== actual[0] || forced[1] !== actual[1]) reasons.add('SHUTTER_PIXEL_LEAK')
      if (!hiddenFullDifference && left.gate.openRatio !== right.gate.openRatio) {
        panoramaEvidence = [await frame({ ...left.view, ...left.gate }, true),
          await frame({ ...right.view, ...right.gate }, true)]
        hiddenFullDifference = panoramaEvidence[0] !== panoramaEvidence[1]
      }
      observations.push({ tick: left.tick, hidden: true, limited: actual, forced })
    }
    if (!visibleDifference) reasons.add('NO_RENDERED_HISTORY_DIFFERENCE')
    if (!hiddenFrames) reasons.add('NO_HIDDEN_RENDERED_FRAMES')
    if (!hiddenFullDifference) reasons.add('NO_FULL_CAMERA_CONTROL')
    return {
      pairId: plan.pairId, status: reasons.size ? 'HEADLESS_VALIDATED' : 'VISUAL_VALIDATED',
      reasons: [...reasons].sort(), hiddenFrames, renderedHistoryDifference: visibleDifference,
      sightlines: Array.from(new Set(a.map(item => item.view.gateProgress))).map(progress => {
        const audit = geometry.get(progress)!
        return { gateProgress: progress, clearCenter: audit.roomOpenSightline,
          shieldedAll: audit.roomShieldedSightline, clearProbes: audit.roomVisibleProbes,
          bladeProbes: audit.totalBladeProbes }
      }),
      panoramaEvidence, observations,
      camera: 'fixed 960x540 pre-commitment capture', cacheEntries: cache.size,
    }
  }
}
