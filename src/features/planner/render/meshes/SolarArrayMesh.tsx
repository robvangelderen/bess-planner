import { Line } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'
import { DEG2RAD } from '@/domain/math'
import { computeSolarPanelCentersInFootprint } from '@/domain/solarFootprintFill'

function footprintPolyline3d(points: Array<[number, number]>, y: number): Array<[number, number, number]> {
  if (points.length < 2) return []
  const out = points.map(([x, z]) => [x, y, z] as [number, number, number])
  const [fx, fz] = points[0]!
  out.push([fx, y, fz])
  return out
}

const _u = new THREE.Vector3()
const _v = new THREE.Vector3()
const _yUp = new THREE.Vector3(0, 1, 0)
const _mAlign = new THREE.Matrix4()
const _mTilt = new THREE.Matrix4()
const _mRot = new THREE.Matrix4()

function panelOrientationQuat(layoutRad: number, tiltDeg: number, out: THREE.Quaternion): THREE.Quaternion {
  const c = Math.cos(layoutRad)
  const s = Math.sin(layoutRad)
  _u.set(c, 0, s)
  _v.set(-s, 0, c)
  _mAlign.makeBasis(_u, _yUp, _v)
  _mTilt.makeRotationAxis(_u, -tiltDeg * DEG2RAD)
  _mRot.copy(_mTilt).multiply(_mAlign)
  return out.setFromRotationMatrix(_mRot)
}

type SolarObj = Extract<PlacedObject, { kind: 'solarArray' }>

export function SolarArrayMesh(props: { obj: PlacedObject; selected: boolean; proxyOnly: boolean }) {
  if (props.obj.kind !== 'solarArray') return null
  return <SolarArrayMeshImpl {...props} obj={props.obj} />
}

function SolarArrayMeshImpl({ obj, selected, proxyOnly }: { obj: SolarObj; selected: boolean; proxyOnly: boolean }) {
  const {
    rows,
    cols,
    panelWidthM,
    panelDepthM,
    gapM,
    tiltDeg,
    color,
    footprint,
    panelLayoutRotationYDeg = 0,
  } = obj.solar

  const footprintActive = Boolean(footprint?.closed && footprint.points.length >= 3)
  const layoutRad = panelLayoutRotationYDeg * DEG2RAD

  const centers = useMemo(() => {
    if (!footprintActive || !footprint) return null
    return computeSolarPanelCentersInFootprint(
      footprint,
      panelWidthM,
      panelDepthM,
      gapM,
      layoutRad,
    )
  }, [footprintActive, footprint, panelWidthM, panelDepthM, gapM, layoutRad])

  const nRect = Math.max(0, rows) * Math.max(0, cols)
  const nFootprint = centers?.length ?? 0
  const nPanels = footprintActive ? nFootprint : nRect
  const instanceBuffer = Math.max(1, nPanels)

  const ref = useRef<THREE.InstancedMesh>(null)
  const wireRef = useRef<THREE.InstancedMesh>(null)

  const geom = useMemo(() => new THREE.BoxGeometry(panelWidthM, 0.06, panelDepthM), [panelWidthM, panelDepthM])
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: color ?? '#22c55e',
        roughness: 0.9,
        metalness: 0.05,
      }),
    [color],
  )

  const wireMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        wireframe: true,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    [],
  )

  const outlinePoints = useMemo(() => {
    if (!footprintActive || !footprint || footprint.points.length < 2) return null
    return footprintPolyline3d(footprint.points, 0.04)
  }, [footprintActive, footprint])

  useLayoutEffect(() => {
    const mesh = ref.current
    const wire = wireRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const qPanel = new THREE.Quaternion()
    const scale = new THREE.Vector3(1, 1, 1)
    panelOrientationQuat(layoutRad, tiltDeg, qPanel)

    const apply = (inst: THREE.InstancedMesh | null) => {
      if (!inst) return
      if (footprintActive && centers) {
        if (centers.length === 0) {
          inst.count = 0
        } else {
          let i = 0
          for (const [x, z] of centers) {
            m.compose(new THREE.Vector3(x, 0.03, z), qPanel, scale)
            inst.setMatrixAt(i++, m)
          }
          inst.count = centers.length
        }
      } else {
        const wTot = cols * panelWidthM + Math.max(0, cols - 1) * gapM
        const dTot = rows * panelDepthM + Math.max(0, rows - 1) * gapM
        const ox = -wTot / 2 + panelWidthM / 2
        const oz = -dTot / 2 + panelDepthM / 2
        let idx = 0
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = ox + c * (panelWidthM + gapM)
            const z = oz + r * (panelDepthM + gapM)
            m.compose(new THREE.Vector3(x, 0.03, z), qPanel, scale)
            inst.setMatrixAt(idx++, m)
          }
        }
        inst.count = nRect
      }
      inst.instanceMatrix.needsUpdate = true
    }

    apply(mesh)
    apply(wire)
  }, [
    rows,
    cols,
    panelWidthM,
    panelDepthM,
    gapM,
    tiltDeg,
    footprintActive,
    centers,
    layoutRad,
    nRect,
    geom,
    mat,
    instanceBuffer,
  ])

  return (
    <group>
      {footprintActive && outlinePoints && !proxyOnly ? (
        <Line
          points={outlinePoints}
          color={selected ? '#fbbf24' : '#4ade80'}
          lineWidth={2}
          dashed={false}
          transparent
          opacity={0.92}
        />
      ) : null}

      <instancedMesh ref={ref} args={[geom, mat, instanceBuffer]} castShadow receiveShadow />
      {selected && !proxyOnly ? (
        <instancedMesh ref={wireRef} args={[geom, wireMat, instanceBuffer]} frustumCulled={false} />
      ) : null}
    </group>
  )
}
