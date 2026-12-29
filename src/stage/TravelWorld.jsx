import { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, useGLTF, useTexture } from '@react-three/drei'
import {
  Box3,
  CanvasTexture,
  CatmullRomCurve3,
  EdgesGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import landscapeUrl from '../assets/travel/landscape.webp'
import { TRAVEL_STOPS } from '../data/stops'
import { press } from '../lib/audio'
import { pitchOfPart } from '../lib/keys'
import { CLEAR, OPAQUE } from './materials'
import {
  BrowserWindow,
  Headset,
  Hourglass,
  Islands,
  Magnifier,
  PaperPlane,
  Piano,
  Potion,
  SecureChat,
  Sensor,
  Servers,
} from './Forms'

/**
 * The line.
 *
 * The stops, laid out down a corridor that drifts left and right and rises
 * slightly, so the journey between them is a curve rather than a slide down
 * a rail — you lose sight of where you were, and the next stop swings into
 * frame instead of simply getting bigger.
 */
const DRIFT = [
  [0, 0],
  [5.5, 0.8],
  [-4.5, -0.4],
  [5, 1.2],
  [-5, 0.3],
  [4.5, -0.5],
]
const SPACING = 15.8
const STOPS = TRAVEL_STOPS.map((_, i) => {
  const [x, y] = DRIFT[i % DRIFT.length]
  return new Vector3(x, y, -i * SPACING)
})
const LENGTH = (STOPS.length - 1) * SPACING

const LINE = new CatmullRomCurve3(STOPS, false, 'catmullrom', 0.4)

/** Where the camera stands relative to the stop it is parked at. */
const PARK = new Vector3(0, 0.35, 8.6)

/**
 * By stop, plus the two sources only the Stack filter can show. `turn` is the
 * resting angle; the sideways part always turns the object towards the text.
 */
const FORMS = {
  hero: { Form: Piano, turn: [0.12, -0.42], out: 0.55 },
  thesis: { Form: Magnifier, turn: [0, 0.42] },
  toi: { Form: Islands, turn: [0.12, -0.25] },
  noita: { Form: Potion, turn: [0.12, 0.3] },
  holoreed: { Form: Headset, turn: [0.15, -0.6] },
  atim: { Form: Sensor, turn: [0.3, 0.5] },
  piano: { Form: Piano, turn: [0.3, -0.5] },
  trace: { Form: Hourglass, turn: [0.2, 0.3] },
  instruments: { Form: Servers, turn: [0.3, -0.5], out: 0.35 },
  signal: { Form: PaperPlane, turn: [0, 0.1] },
  reekon: { Form: SecureChat, turn: [0.1, 0.35], out: 0.3 },
  site: { Form: BrowserWindow, turn: [0.08, 0.4], out: 0.35 },
}

/**
 * Drop `<stop>.glb` into src/assets/models (toi.glb, noita.glb, ...) and it
 * replaces the built-in object of that stop. No code change needed.
 */
const MODELS = Object.fromEntries(
  Object.entries(
    import.meta.glob('../assets/models/*.glb', { eager: true, query: '?url', import: 'default' })
  ).map(([path, url]) => [path.split('/').pop().replace('.glb', ''), url])
)
const MODEL_SIZE = 2.6
/** Per-model nudges: `out` moves it away from the text panel. */
const MODEL_FIT = {
  toi: { out: 0.7, scale: 1.05 },
  noita: { out: 0.5, scale: 0.86, turn: [0.1, 0.22] },
  holoreed: { out: 0.15, scale: 1.1 },
  piano: { out: 0.2 },
  // Always from its left: from the right, one battery hides the other.
  atim: { out: 0.15, yaw: -0.4 },
}

/** How far a pressed key of the keyboard model sinks, in the model's units. */
const KEY_TRAVEL = 0.12

/**
 * One mesh per material instead of one per part.
 *
 * The Tale of Immortal model is 143 separate parts sharing 14 materials, and
 * each part is a draw call on every frame. Nothing in these models moves on its
 * own, so the parts can be baked together. Transparent parts are left alone:
 * they have to be sorted one by one.
 */
const mergeParts = (source) => {
  source.updateMatrixWorld(true)
  const merged = new Group()
  const groups = new Map()
  const add = (geometry, material, name) => {
    const mesh = new Mesh(geometry, material)
    mesh.name = name
    merged.add(mesh)
  }

  source.traverse((part) => {
    if (!part.isMesh) return
    const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld)
    // A mirrored part would come out inside out once its matrix is baked in.
    const mirrored = part.matrixWorld.determinant() < 0
    if (mirrored && geometry.index) {
      const { array } = geometry.index
      for (let i = 0; i < array.length; i += 3) {
        const first = array[i]
        array[i] = array[i + 2]
        array[i + 2] = first
      }
    }
    if (part.material.transparent) return add(geometry, part.material, part.name)
    // Only identical layouts can be joined.
    const layout = Object.entries(geometry.attributes)
      .map(([name, a]) => `${name}${a.itemSize}${a.array.constructor.name}${a.normalized}`)
      .sort()
    const id = [part.material.uuid, Boolean(geometry.index), ...layout].join()
    if (!groups.has(id)) groups.set(id, { material: part.material, parts: [] })
    groups.get(id).parts.push(geometry)
  })

  for (const { material, parts } of groups.values()) {
    const joined = parts.length > 1 ? mergeGeometries(parts) : parts[0]
    if (joined) add(joined, material, material.name)
    else parts.forEach((geometry) => add(geometry, material, material.name))
  }
  return merged
}

/** Puts a model on the two shared shaders. See materials.js. */
const shareShaders = (source) => {
  const swapped = new Map()
  source.traverse((part) => {
    if (!part.isMesh) return
    const from = part.material
    if (!swapped.has(from)) {
      const to = new MeshStandardMaterial({
        name: from.name,
        color: from.color,
        roughness: from.roughness,
        metalness: from.metalness,
        emissive: from.emissive,
        emissiveIntensity: from.emissiveIntensity,
        opacity: from.opacity,
        ...(from.transparent ? CLEAR : OPAQUE),
      })
      // Clear glass vanishes in front of pale paper, which left the flask's
      // cork hanging in mid-air. Tint it enough to show its outline.
      if (from.name === 'Glass') {
        to.color.set('#b9a4ee')
        to.opacity = 0.5
      }
      swapped.set(from, to)
    }
    part.material = swapped.get(from)
  })
  return source
}

/** Merged once per file: the Stack stop shows models other stops also use. */
const preparedModels = new WeakMap()
const prepare = (source) => {
  if (!preparedModels.has(source)) {
    shareShaders(source)
    // Piano keys move separately, so a model that has them stays in parts.
    let playable = false
    source.traverse((part) => {
      if (pitchOfPart(part.name) !== null) playable = true
    })
    preparedModels.set(source, playable ? source : mergeParts(source))
  }
  return preparedModels.get(source)
}

/**
 * A generated model, centred and scaled to match the built-in objects. If it
 * has piano keys among its parts, they can be played.
 */
const Model = ({ url }) => {
  const source = useGLTF(url, false).scene
  const { scene, scale, offset, keys } = useMemo(() => {
    // Cloned, because the Stack stop can show a model its own stop also uses.
    const scene = prepare(source).clone(true)
    const keys = new Map()
    scene.traverse((part) => {
      if (pitchOfPart(part.name) !== null) keys.set(part, { rest: part.position.y, down: 0 })
    })

    const box = new Box3().setFromObject(scene)
    const size = box.getSize(new Vector3())
    const k = MODEL_SIZE / Math.max(size.x, size.y, size.z, 0.001)
    const offset = box.getCenter(new Vector3()).multiplyScalar(-k).toArray()
    return { scene, scale: k, offset, keys }
  }, [source])

  const last = useRef(null)
  const play = (part) => {
    last.current = part
    keys.get(part).down = 1
    press(pitchOfPart(part.name))
  }

  useFrame((_, dt) => {
    for (const [part, key] of keys) {
      key.down = Math.max(0, key.down - dt * 3.5)
      part.position.y = key.rest - key.down * KEY_TRAVEL
    }
  })

  // Stopping at the first hit means the case blocks the keys behind it.
  const handlers = keys.size > 0 && {
    onPointerDown: (event) => {
      event.stopPropagation()
      if (keys.has(event.object)) play(event.object)
    },
    onPointerMove: (event) => {
      event.stopPropagation()
      const over = keys.has(event.object)
      document.body.style.cursor = over ? 'pointer' : ''
      // Dragging across the keys is a glissando.
      if (over && event.buttons === 1 && event.object !== last.current) play(event.object)
    },
    onPointerOut: () => {
      document.body.style.cursor = ''
    },
  }

  return (
    <group position={offset} scale={scale}>
      <primitive object={scene} {...handlers} />
    </group>
  )
}

/**
 * Light and dark are the same landscape at two times of day. The fog has to
 * match the picture's horizon or distant lines end in a visible band.
 */
const ROOM = {
  light: { fog: '#f1efec', grid: '#8fb0a5', gate: '#9dbab0', landscape: 1, ambient: 1.9, sun: 2.4 },
  dark: { fog: '#141817', grid: '#5c7d73', gate: '#6d9085', landscape: 0.035, ambient: 1, sun: 1.9 },
}

/** Never show more of the panorama than this, so there is always some to cross. */
const MAX_VIEW = 0.76

/** The landscape behind everything; it pans from its left end to its right. */
const Landscape = ({ progress, intensity }) => {
  const texture = useTexture(landscapeUrl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    texture.colorSpace = SRGBColorSpace
    texture.needsUpdate = true
    scene.background = texture
    return () => {
      scene.background = null
    }
  }, [scene, texture])

  useFrame(({ size }) => {
    // Every frame, because drei's <Environment> resets this when it mounts.
    scene.backgroundIntensity = intensity
    const image = texture.image.width / texture.image.height
    const view = size.width / size.height
    const w = Math.min(MAX_VIEW, view / image)
    const h = Math.min(1, (w * image) / view)
    texture.repeat.set(w, h)
    texture.offset.set((1 - w) * (progress.current / (STOPS.length - 1)), 0)
  })

  return null
}

/** Graph paper, lines only, so the landscape shows through the squares. */
const useGridTexture = (repeat, color) => {
  const texture = useMemo(() => {
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.35
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i <= size; i += 32) {
      ctx.moveTo(i + 0.5, 0)
      ctx.lineTo(i + 0.5, size)
      ctx.moveTo(0, i + 0.5)
      ctx.lineTo(size, i + 0.5)
    }
    ctx.stroke()
    ctx.globalAlpha = 0.8
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, size - 2, size - 2)

    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.wrapS = RepeatWrapping
    map.wrapT = RepeatWrapping
    map.repeat.set(repeat, (repeat * (LENGTH + 140)) / 220)
    map.anisotropy = 8
    return map
  }, [repeat, color])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

/**
 * One stop: its chapter's object, standing off to one side of the line.
 *
 * It sways instead of spinning, because these are recognisable things and a
 * paper plane seen from behind is just a triangle. It also only exists near
 * its own stop: left at full size, the later ones hang behind the text and the
 * one you are leaving fills the screen as the camera passes through it.
 */
const Station = ({ at, index, progress, world, picked, reduced }) => {
  const outer = useRef(null)
  const inner = useRef(null)
  const wanted = picked ?? TRAVEL_STOPS[index].key
  /** What is on show; it shrinks away before `wanted` takes its place. */
  const [key, setKey] = useState(wanted)
  const swap = useRef(1)
  /** Grows in if the visitor got here before the object did. */
  const appear = useRef(index === 0 ? 1 : 0)
  const onArrive = useCallback(() => {
    world.groups[index] = outer.current
  }, [world, index])
  const { Form, ...formFit } = FORMS[key]
  const modelFit = MODELS[key] && { out: 0, ...MODEL_FIT[key] }
  const { turn, out = 0, scale: fit = 1, yaw } = { ...formFit, ...modelFit }
  const narrow = useThree(({ size }) => size.width < size.height)

  // Stops alternate which side of the line they sit on, so the HTML panel
  // always has the opposite half of the frame to itself.
  const hand = index % 2 === 0 ? 1 : -1
  const isHere = () => Math.abs(progress.current - index) < 0.4

  useFrame(({ clock, camera, size: view }, dt) => {
    if (!outer.current || !inner.current) return
    if (!world.ready.has(index)) {
      outer.current.visible = false
      return
    }

    const changing = wanted !== key
    swap.current = MathUtils.clamp(swap.current + (changing ? -dt : dt) * 5, 0, 1)
    if (changing && (reduced || swap.current === 0)) setKey(wanted)
    const swapped = reduced ? 1 : MathUtils.smoothstep(swap.current, 0, 1)

    const away = Math.abs(progress.current - index)
    const size = (1 - MathUtils.smoothstep(away, 0.12, 0.62)) * swapped * appear.current
    appear.current = reduced ? 1 : Math.min(1, appear.current + dt * 2.5)
    // See Loader: drawn once, far too small to see, right in front of the
    // camera so that nothing culls it.
    if (size <= 0.01 && index === world.warming) {
      outer.current.visible = true
      outer.current.scale.setScalar(0.0001)
      outer.current.position.set(0, 0, -PARK.z).applyQuaternion(camera.quaternion).add(camera.position)
      return
    }
    outer.current.visible = size > 0.01
    if (!outer.current.visible && !changing) return
    outer.current.scale.setScalar(Math.max(0.01, size * (narrow ? 0.24 : 1)))

    // A phone has no other half, so there the object is pinned to the screen,
    // small, in the free corner beside the stop's title.
    if (narrow) {
      const halfWidth = 2.96 * (view.width / view.height)
      outer.current.position
        .set(halfWidth - 0.58, 2.08, -PARK.z)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
      outer.current.quaternion.copy(camera.quaternion)
    } else {
      outer.current.position.set(at.x + hand * (2.9 + out), at.y + 0.1, at.z)
      outer.current.quaternion.identity()
    }

    const t = reduced ? 0 : clock.elapsedTime
    inner.current.rotation.x = turn[0] + Math.sin(t * 0.5 + index) * 0.06
    inner.current.rotation.y = (yaw ?? -hand * Math.abs(turn[1])) + Math.sin(t * 0.36 + index * 2) * 0.24
    inner.current.position.y = Math.sin(t * 0.7 + index) * 0.07
  })

  return (
    <group ref={outer}>
      <group ref={inner}>
        {MODELS[key] ? (
          <Suspense fallback={null}>
            <Arrived onArrive={onArrive} />
            <group scale={fit}>
              <Model url={MODELS[key]} />
            </group>
          </Suspense>
        ) : (
          <>
            <Arrived onArrive={onArrive} />
            <Form still={reduced} isHere={isHere} />
          </>
        )}
      </group>
    </group>
  )
}

/**
 * The gates between stops.
 *
 * Empty space reads as nothing moving. Thin wireframe frames strung along
 * the line give the flight something to pass *through*, which is the only
 * reason the travel registers as distance covered rather than a dissolve.
 */
const GATES = 5 * (STOPS.length - 1)
const Gates = ({ color }) => {
  // One geometry, shared by every gate: a separate edge buffer for
  // each identical square would be pure waste.
  const geometry = useMemo(() => new EdgesGeometry(new PlaneGeometry(1, 1)), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  const gates = useMemo(() => {
    const out = []
    for (let i = 1; i <= GATES; i += 1) {
      const p = LINE.getPointAt(i / (GATES + 1))
      out.push({ key: i, position: [p.x, p.y, p.z], scale: 7 + (i % 3) * 1.6 })
    }
    return out
  }, [])

  return (
    <group>
      {gates.map((gate) => (
        <lineSegments key={gate.key} geometry={geometry} position={gate.position} scale={gate.scale}>
          <lineBasicMaterial color={color} transparent opacity={0.45} />
        </lineSegments>
      ))}
    </group>
  )
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

/**
 * Waits, without blocking, for the graphics card to get through what it was
 * sent. Three can only ask whether a shader is ready where the browser has
 * KHR_parallel_shader_compile; elsewhere it assumes yes and freezes.
 */
const cardIdle = async (gl) => {
  if (gl.getExtension('KHR_parallel_shader_compile')) return
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  gl.flush()
  // Never for ever: a lost context would not answer.
  const limit = performance.now() + 8000
  while (
    performance.now() < limit &&
    gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED
  ) {
    await nextFrame()
  }
  gl.deleteSync(fence)
}

/**
 * Loads the world a piece at a time, without freezing the page.
 *
 * Compiling a shader takes the graphics driver a long moment, and drawing with
 * one that is not finished blocks everything until it is. So nothing is drawn
 * before the opening stop's shaders are ready, and every other stop uses those
 * same shaders. The others come in one by one behind it, starting with wherever
 * the visitor is heading, and each is drawn once at an invisible size: that
 * uploads its geometry, so it does not happen in the middle of a flight.
 */
const Loader = ({ world, targetRef, progress, onMount, onShown, onDone }) => {
  const { gl, scene, camera, invalidate } = useThree()

  useEffect(() => {
    let live = true

    const load = async () => {
      // The lights and the environment are part of what gets compiled.
      await nextFrame()
      await nextFrame()
      if (!live) return
      try {
        await gl.compileAsync(scene, camera)
        await cardIdle(gl.getContext())
      } catch {
        // Only a head start; anything missed compiles when it is drawn.
      }
      if (!live) return
      world.ready.add(0)
      world.open = true
      invalidate()
      // The first picture is the slowest one, so it is drawn before the fade-in.
      await nextFrame()
      await nextFrame()
      await cardIdle(gl.getContext())
      if (!live) return
      onShown()

      const left = STOPS.map((_, i) => i).filter((i) => !world.ready.has(i))
      while (left.length) {
        await nextFrame()
        if (!live) return
        const target = targetRef.current
        // Let a flight finish first, unless what it is flying to is missing.
        const flying = Math.abs(progress.current - target) > 0.02
        if (flying && !left.includes(target)) continue

        const next = left.includes(target) ? target : left[0]
        left.splice(left.indexOf(next), 1)
        onMount(next)
        while (live && !world.groups[next]) await nextFrame()
        if (!live) return
        world.warming = next
        world.ready.add(next)
        invalidate()
        await nextFrame()
        await nextFrame()
        world.warming = -1
      }
      if (live) onDone()
    }
    load()

    return () => {
      live = false
    }
  }, [gl, scene, camera, invalidate, world, targetRef, progress, onMount, onShown, onDone])

  // A positive priority hands the drawing over to us, so it can wait.
  useFrame(() => {
    if (world.open) gl.render(scene, camera)
  }, 1)

  return null
}

/** Tells the Loader that a stop's object is in the scene, model included. */
const Arrived = ({ onArrive }) => {
  useEffect(() => onArrive(), [onArrive])
  return null
}

/** Sharpness steps, best first. A slow machine moves down, never back up. */
const SHARPNESS = [1.5, 1.15, 0.85]

/** The camera, riding the line. */
const Rig = ({ targetRef, progress: eased, reduced }) => {
  const look = useMemo(() => new Vector3(), [])
  const at = useMemo(() => new Vector3(), [])
  const invalidate = useThree((state) => state.invalidate)

  useFrame((state, dt) => {
    const target = targetRef.current
    eased.current = reduced
      ? target
      : MathUtils.damp(eased.current, target, 2.4, Math.min(dt, 0.1))

    const u = STOPS.length > 1 ? eased.current / (STOPS.length - 1) : 0
    // getPoint, not getPointAt: only the former passes through each stop at
    // whole numbers, which is what parks every object in the same place.
    LINE.getPoint(Math.min(1, Math.max(0, u)), at)

    state.camera.position.set(at.x + PARK.x, at.y + PARK.y, at.z + PARK.z)
    // Look a little further down the line than where we are, so the camera
    // leans into the curve on the way rather than staring sideways.
    LINE.getPoint(Math.min(1, Math.max(0, u + 0.04)), look)
    state.camera.lookAt(look.x, look.y + 0.1, look.z)

    if (reduced) invalidate()
  })

  return null
}

const TravelWorld = ({ targetRef, theme = 'light', picked = null, reduced = false }) => {
  const room = ROOM[theme] ?? ROOM.light
  const floor = useGridTexture(70, room.grid)
  /** Where the camera is on the line right now, in stops. */
  const progress = useRef(0)
  /** Loading progress, read every frame, so not React state. See Loader. */
  const [world] = useState(() => ({ open: false, ready: new Set(), groups: [], warming: -1 }))
  const [mounted, setMounted] = useState([0])
  const [shown, setShown] = useState(false)
  const [ready, setReady] = useState(false)
  const onMount = useCallback(
    (i) => setMounted((list) => (list.includes(i) ? list : [...list, i])),
    []
  )
  const onShown = useCallback(() => setShown(true), [])
  const onDone = useCallback(() => setReady(true), [])
  const [level, setLevel] = useState(0)

  return (
    <Canvas
      className="stage__gl"
      style={{ opacity: shown ? 1 : 0, transition: 'opacity 0.7s ease-out' }}
      dpr={Math.min(window.devicePixelRatio || 1, SHARPNESS[level])}
      frameloop={reduced ? 'demand' : 'always'}
      camera={{ position: [0, 0.35, 8.6], fov: 38, far: 140 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        // Asking for errors makes the browser wait for the driver. Only stock
        // materials are used here, so there is nothing of ours to debug.
        gl.debug.checkShaderErrors = false
      }}
    >
      {/* The far end dissolves into the landscape's own haze. */}
      <fog attach="fog" args={[room.fog, 18, 62]} />

      <Loader
        world={world}
        targetRef={targetRef}
        progress={progress}
        onMount={onMount}
        onShown={onShown}
        onDone={onDone}
      />
      {/* Measured only after loading, which is slow on every machine. */}
      {ready && !reduced && level < SHARPNESS.length - 1 && (
        <PerformanceMonitor
          key={level}
          bounds={() => [45, Infinity]}
          onDecline={() => setLevel((current) => Math.min(current + 1, SHARPNESS.length - 1))}
        />
      )}

      <Rig targetRef={targetRef} progress={progress} reduced={reduced} />

      <Suspense fallback={null}>
        <Landscape progress={progress} intensity={room.landscape} />
      </Suspense>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.2, -LENGTH / 2]}>
        <planeGeometry args={[150, LENGTH + 140]} />
        <meshBasicMaterial map={floor} transparent depthWrite={false} toneMapped={false} />
      </mesh>

      <Gates color={room.gate} />

      {/* The environment only gives reflections; matte colours need real light. */}
      <ambientLight intensity={room.ambient} />
      <directionalLight position={[4, 8, 9]} intensity={room.sun} />

      {mounted.map((i) => (
        <Station
          key={i}
          at={STOPS[i]}
          index={i}
          progress={progress}
          world={world}
          picked={TRAVEL_STOPS[i].key === 'instruments' ? picked : null}
          reduced={reduced}
        />
      ))}

      <Environment resolution={256}>
        <Lightformer intensity={2.4} position={[0, 4, -10]} scale={[16, 8, 1]} color="#ffffff" />
        <Lightformer intensity={1.5} position={[-8, 1, 0]} scale={[8, 8, 1]} color="#bfe8ff" />
        <Lightformer intensity={1.3} position={[8, -2, 0]} scale={[8, 8, 1]} color="#ffe6c2" />
      </Environment>
    </Canvas>
  )
}

export default memo(TravelWorld)
