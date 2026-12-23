import * as T from 'three'
import type { EpisodeView } from './contracts'

type PatrolView = Extract<EpisodeView, { kind: 'patrol' }>

/** A Three.js conformance view of the legacy grid's public fields. */
export function patrolRenderer() {
  const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
  renderer.setSize(480, 288, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0xf4f7fa)
  const camera = new T.OrthographicCamera(0, 10, 6, 0, 0.1, 20)
  camera.position.z = 10

  const geometry = new T.PlaneGeometry(.88, .88)
  const arrowGeometry = new T.CircleGeometry(.25, 3)
  const materials = {
    wall: new T.MeshBasicMaterial({ color: 0x475569 }),
    exit: new T.MeshBasicMaterial({ color: 0x12804c }),
    agent: new T.MeshBasicMaterial({ color: 0x146bc1 }),
    robot: new T.MeshBasicMaterial({ color: 0xc51d2b }),
    heading: new T.MeshBasicMaterial({ color: 0xffffff }),
  }

  function add(pos: readonly [number, number], material: T.Material, height = 0) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(pos[0] + .5, 5.5 - pos[1], height)
    scene.add(mesh)
  }

  return {
    capture(view: PatrolView) {
      scene.clear()
      for (const wall of view.walls) add(wall, materials.wall)
      add(view.exit, materials.exit)
      if (view.robot) {
        const { pos, heading } = view.robot
        add(pos, materials.robot, .1)
        const arrow = new T.Mesh(arrowGeometry, materials.heading)
        arrow.rotation.z = { E: 0, N: Math.PI / 2, W: Math.PI, S: -Math.PI / 2 }[heading]
        arrow.position.set(pos[0] + .5, 5.5 - pos[1], .15)
        scene.add(arrow)
      }
      add(view.player, materials.agent, .2)
      renderer.render(scene, camera)
      return renderer.domElement.toDataURL('image/png')
    },
    dispose() {
      geometry.dispose()
      arrowGeometry.dispose()
      for (const material of Object.values(materials)) material.dispose()
      renderer.dispose()
    },
  }
}
