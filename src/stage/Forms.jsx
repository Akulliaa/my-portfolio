import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { press, strike } from '../lib/audio'
import { blackPitch, whitePitch } from '../lib/keys'
import { CLEAR, OPAQUE } from './materials'
import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Vector2,
  Vector3,
} from 'three'

/**
 * One object per stop, each standing for its chapter or project.
 *
 * They replaced a set of knots and donuts that looked good and meant nothing.
 * Everything is built from primitives, about three units across and facing
 * +z, so there are no models to download.
 */

const INK = '#17211e'
const PAPER = '#fbfdfc'
const MINT = '#2bb892'
const BLUE = '#6e78d8'
const PINK = '#d4618f'
const AMBER = '#e2a33c'

/** Tinted and shiny rather than refracting: that redrew the scene behind it. */
const Glass = ({ tone, ...rest }) => (
  <meshStandardMaterial
    {...CLEAR}
    color={tone}
    opacity={0.42}
    roughness={0.06}
    envMapIntensity={1.5}
    {...rest}
  />
)

const Satin = ({ color, ...rest }) => (
  <meshStandardMaterial {...OPAQUE} color={color} roughness={0.28} {...rest} />
)

// --- Overture: a keyboard with the piano roll falling onto it -----------

const KEY_W = 0.38
const keyX = (i) => (i - 3) * KEY_W
const BLACK_KEYS = [0, 1, 3, 4, 5]
/** key, phase in the loop, length, colour */
const NOTES = [
  [0, 0.0, 0.5, MINT],
  [2, 0.16, 0.34, BLUE],
  [4, 0.3, 0.62, PINK],
  [6, 0.44, 0.3, AMBER],
  [3, 0.56, 0.42, MINT],
  [1, 0.7, 0.56, BLUE],
  [5, 0.84, 0.36, PINK],
]
const DROP = 2.3

/** `isHere` says whether the camera is parked at this piano. */
export const Piano = ({ still, isHere }) => {
  const notes = useRef([])
  const keys = useRef([])
  const landed = useRef([])
  /** How far each clicked key is still down, 1 to 0. Blacks follow the whites. */
  const pushed = useRef(Array(14).fill(0))

  const playable = (slot, pitch) => {
    const play = (event) => {
      event.stopPropagation()
      pushed.current[slot] = 1
      press(pitch)
    }
    return {
      onPointerDown: play,
      // Dragging across the keys is a glissando.
      onPointerEnter: (event) => {
        event.stopPropagation()
        document.body.style.cursor = 'pointer'
        if (event.buttons === 1) play(event)
      },
      onPointerLeave: () => {
        document.body.style.cursor = ''
      },
    }
  }

  useFrame(({ clock }, dt) => {
    pushed.current.forEach((value, slot) => {
      pushed.current[slot] = Math.max(0, value - dt * 3.5)
      if (keys.current[slot]) keys.current[slot].rotation.x = pushed.current[slot] * 0.08
    })

    const t = still ? 0 : clock.elapsedTime * 0.13
    NOTES.forEach(([key, phase, length], i) => {
      const note = notes.current[i]
      if (!note) return
      const p = (phase + t) % 1
      const bottom = DROP * (1 - p / 0.86)
      // Once a note reaches the key it is swallowed from below, as in a roll.
      const left = Math.max(0, length + Math.min(0, bottom))
      const grow = Math.min(1, p / 0.08)
      note.visible = left > 0.01
      note.scale.set(grow, Math.max(0.01, left / length), grow)
      note.position.y = Math.max(0, bottom) + left / 2
      const down = bottom <= 0 && left > 0.01
      if (down && keys.current[key]) keys.current[key].rotation.x = 0.07
      // `strike` is silent unless the visitor has turned the sound on.
      if (down && !landed.current[i] && !still && isHere?.()) strike(whitePitch(key), 0.55)
      landed.current[i] = down
    })
  })

  return (
    <group position={[0, -0.75, 0]} rotation={[0.42, 0, 0]}>
      {Array.from({ length: 7 }, (_, i) => (
        <group
          key={i}
          position={[keyX(i), 0, -0.5]}
          ref={(el) => (keys.current[i] = el)}
          {...playable(i, whitePitch(i))}
        >
          <RoundedBox args={[KEY_W - 0.03, 0.2, 1.5]} radius={0.035} position={[0, 0, 0.75]}>
            <Satin color={PAPER} />
          </RoundedBox>
        </group>
      ))}
      {BLACK_KEYS.map((i) => (
        <group
          key={i}
          position={[keyX(i) + KEY_W / 2, 0.16, -0.47]}
          ref={(el) => (keys.current[7 + i] = el)}
          {...playable(7 + i, blackPitch(i))}
        >
          <RoundedBox args={[0.2, 0.2, 0.9]} radius={0.03} position={[0, 0, 0.45]}>
            <Satin color={INK} />
          </RoundedBox>
        </group>
      ))}
      <RoundedBox args={[KEY_W * 7 + 0.2, 0.42, 0.24]} radius={0.06} position={[0, 0.06, -0.6]}>
        <Glass tone={MINT} />
      </RoundedBox>
      <group position={[0, 0.3, -0.6]} rotation={[-0.42, 0, 0]}>
        {NOTES.map(([key, , length, color], i) => (
          <group key={i} position={[keyX(key), 0, 0]} ref={(el) => (notes.current[i] = el)}>
            <RoundedBox args={[0.27, length, 0.16]} radius={0.05}>
              <Satin color={color} />
            </RoundedBox>
          </group>
        ))}
      </group>
    </group>
  )
}

// --- Approach: noise everywhere, plain lines under the lens -------------

const LENS = { x: 0.12, y: 0.22, r: 0.82 }

/** Scrambled blocks, deterministic, leaving the disc under the lens empty. */
const NOISE = (() => {
  const out = []
  for (let row = 0; row < 11; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const n = Math.abs(Math.sin(row * 12.99 + col * 78.23) * 43758.5) % 1
      const x = (col - 4.5) * 0.24
      const y = (row - 5) * 0.25
      if (n < 0.28 || Math.hypot(x - LENS.x, y - LENS.y) < LENS.r + 0.08) continue
      out.push({ x, y, w: 0.08 + n * 0.12, h: 0.06 + ((n * 7) % 1) * 0.1 })
    }
  }
  return out
})()

const LINES = [
  [0.4, 0.8, MINT],
  [0.14, 1.15, INK],
  [-0.12, 1.0, INK],
  [-0.38, 0.7, BLUE],
]

export const Magnifier = () => (
  <group>
    <RoundedBox args={[2.7, 3, 0.1]} radius={0.05} position={[0, 0, -0.3]}>
      <Satin color="#cfe6dd" />
    </RoundedBox>
    {NOISE.map((b, i) => (
      <mesh key={i} position={[b.x, b.y, -0.23]}>
        <boxGeometry args={[b.w, b.h, 0.04]} />
        <meshStandardMaterial {...OPAQUE} color="#7d938a" roughness={0.6} />
      </mesh>
    ))}
    {LINES.map(([y, w, color]) => (
      <RoundedBox
        key={y}
        args={[w, 0.12, 0.05]}
        radius={0.024}
        position={[LENS.x - (1.15 - w) / 2, LENS.y + y, -0.2]}
      >
        <Satin color={color} />
      </RoundedBox>
    ))}
    <group position={[LENS.x, LENS.y, 0.3]}>
      <mesh>
        <torusGeometry args={[LENS.r, 0.085, 24, 96]} />
        <Satin color={INK} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[LENS.r, LENS.r, 0.05, 72]} />
        <Glass tone="#bfeee0" opacity={0.22} />
      </mesh>
      <group rotation={[0, 0, -Math.PI / 4]}>
        <mesh position={[LENS.r + 0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.13, 0.75, 12, 28]} />
          <Satin color={MINT} />
        </mesh>
      </group>
    </group>
  </group>
)

// --- Tale of Immortal: two worlds, one thread keeping them in step ---------

const THREAD = new CatmullRomCurve3([
  new Vector3(-0.98, 0.52, 0.12),
  new Vector3(-0.45, 0.2, 0.3),
  new Vector3(0.3, 0.75, 0.3),
  new Vector3(0.98, 0.92, 0.12),
])

const Island = ({ robe, ...rest }) => (
  <group {...rest}>
    <mesh position={[0, -0.5, 0]} rotation={[Math.PI, 0.4, 0]}>
      <coneGeometry args={[0.72, 1.05, 7, 3]} />
      <Satin color="#8b9a9b" />
    </mesh>
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.7, 0.74, 0.14, 7]} />
      <Satin color={MINT} />
    </mesh>
    {/* Robe, head, topknot */}
    <mesh position={[0, 0.42, 0]}>
      <coneGeometry args={[0.24, 0.66, 28]} />
      <Satin color={robe} />
    </mesh>
    <mesh position={[0, 0.79, 0]}>
      <sphereGeometry args={[0.13, 28, 20]} />
      <Satin color="#f3dcc8" />
    </mesh>
    <mesh position={[0, 0.88, -0.02]}>
      <sphereGeometry args={[0.115, 28, 20]} />
      <Satin color={INK} />
    </mesh>
    <mesh position={[0, 1.02, 0]}>
      <sphereGeometry args={[0.055, 18, 14]} />
      <Satin color={INK} />
    </mesh>
    {[0.32, 0.54].map((y, i) => (
      <mesh key={y} position={[-0.44, y, -0.2]}>
        <coneGeometry args={[0.2 - i * 0.05, 0.34, 7]} />
        <Satin color="#1f7d63" />
      </mesh>
    ))}
  </group>
)

export const Islands = () => (
  <group position={[0.2, 0, 0]} scale={0.8}>
    <Island robe={PAPER} position={[-0.98, 0.05, 0]} />
    <Island robe={BLUE} position={[0.98, 0.45, 0]} />
    <mesh>
      <tubeGeometry args={[THREAD, 80, 0.028, 12]} />
      <Satin color={AMBER} />
    </mesh>
  </group>
)

// --- Noita Kirja: a flask, since the game is mostly about mixing things ----

const FLASK = [
  [0, -1.15], [0.55, -1.12], [0.92, -0.88], [1.05, -0.5], [0.98, -0.1], [0.72, 0.24],
  [0.38, 0.46], [0.28, 0.66], [0.28, 1.02], [0.38, 1.08], [0.38, 1.16],
].map(([x, y]) => new Vector2(x, y))
const LIQUID = [
  [0, -1.06], [0.52, -1.03], [0.84, -0.82], [0.95, -0.5], [0.9, -0.2], [0, -0.2],
].map(([x, y]) => new Vector2(x, y))
const BUBBLES = [
  [-0.3, 0.0, 0.1], [0.24, 0.06, 0.07], [0.02, 0.3, 0.06], [-0.08, 0.62, 0.05],
]

export const Potion = () => (
  <group>
    <mesh>
      <latheGeometry args={[LIQUID, 72]} />
      <Satin color="#7c5be0" emissive="#5636c2" emissiveIntensity={0.25} />
    </mesh>
    {BUBBLES.map(([x, y, radius]) => (
      <mesh key={y} position={[x, y, 0]}>
        <sphereGeometry args={[radius, 24, 18]} />
        <Satin color="#a996f2" />
      </mesh>
    ))}
    <mesh>
      <latheGeometry args={[FLASK, 72]} />
      <Glass tone="#d9cffb" opacity={0.3} />
    </mesh>
    <mesh position={[0, 1.24, 0]}>
      <cylinderGeometry args={[0.29, 0.24, 0.34, 32]} />
      <Satin color="#b98a5a" />
    </mesh>
    <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.33, 0.045, 14, 48]} />
      <Satin color={AMBER} />
    </mesh>
  </group>
)

// --- Holo'Réed: the mixed-reality headset the patients wear ----------------

export const Headset = () => (
  <group rotation={[0.1, 0, 0]}>
    <mesh position={[0, 0.05, -0.75]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.95, 2.4]}>
      <torusGeometry args={[1.15, 0.075, 18, 96]} />
      <Satin color={PAPER} />
    </mesh>
    <RoundedBox args={[1, 0.62, 0.34]} radius={0.14} position={[0, 0.05, -1.85]}>
      <Satin color={INK} />
    </RoundedBox>
    <RoundedBox args={[2.3, 1, 0.5]} radius={0.24} smoothness={8} position={[0, 0, 0.3]}>
      <Satin color={PAPER} />
    </RoundedBox>
    <RoundedBox args={[2.12, 0.8, 0.3]} radius={0.14} smoothness={8} position={[0, 0, 0.5]}>
      <Satin color="#28202c" roughness={0.08} />
    </RoundedBox>
    {[-0.5, 0.5].map((x) => (
      <mesh key={x} position={[x, 0, 0.66]}>
        <torusGeometry args={[0.2, 0.022, 14, 48]} />
        <Satin color="#ee6f55" emissive="#bb3419" emissiveIntensity={0.5} />
      </mesh>
    ))}
  </group>
)

// --- ATIM: a radio sensor and the two cells whose life is being estimated --

export const Sensor = () => (
  <group position={[0, -0.25, 0]}>
    <RoundedBox args={[1.7, 1.25, 0.6]} radius={0.12} smoothness={6} position={[-0.25, 0.1, 0]}>
      <Satin color={PAPER} />
    </RoundedBox>
    <RoundedBox args={[1.3, 0.5, 0.05]} radius={0.024} position={[-0.25, 0.22, 0.31]}>
      <Satin color={INK} />
    </RoundedBox>
    {[0.3, 0.44, 0.24, 0.36, 0.18].map((h, i) => (
      <mesh key={h} position={[-0.7 + i * 0.22, 0.02 + h * 0.4, 0.345]}>
        <boxGeometry args={[0.1, h * 0.8, 0.02]} />
        <meshStandardMaterial {...OPAQUE} color={AMBER} emissive={AMBER} emissiveIntensity={0.4} />
      </mesh>
    ))}
    <mesh position={[0.36, 0.95, -0.05]}>
      <cylinderGeometry args={[0.1, 0.1, 0.24, 28]} />
      <Satin color={AMBER} />
    </mesh>
    <mesh position={[0.36, 1.48, -0.05]}>
      <capsuleGeometry args={[0.065, 0.85, 10, 24]} />
      <Satin color={INK} />
    </mesh>
    {[0, 1].map((i) => (
      <group key={i} position={[0.85 + i * 0.44, -0.18 - i * 0.02, 0.35]}>
        <mesh>
          <cylinderGeometry args={[0.19, 0.19, 0.95, 36]} />
          <Satin color={i ? MINT : AMBER} />
        </mesh>
        <mesh position={[0, 0.51, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.09, 24]} />
          <Satin color="#c9d2cf" />
        </mesh>
      </group>
    ))}
  </group>
)

// --- Timeline: an hourglass ---------------------------------------------

export const Hourglass = () => {
  const profile = useMemo(() => {
    const out = []
    for (let i = 0; i <= 60; i += 1) {
      const v = (i / 60) * 2 - 1
      out.push(new Vector2(0.07 + 0.72 * Math.sin((Math.min(1, Math.abs(v) * 1.15) * Math.PI) / 2) ** 1.5, v * 1.15))
    }
    return out
  }, [])

  return (
    <group>
      <mesh>
        <latheGeometry args={[profile, 72]} />
        <Glass tone="#bfeee0" opacity={0.26} />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.46, 0.6, 48]} />
        <Satin color={AMBER} />
      </mesh>
      <mesh position={[0, -0.4, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.9, 10]} />
        <Satin color={AMBER} />
      </mesh>
      <mesh position={[0, -0.88, 0]}>
        <coneGeometry args={[0.64, 0.5, 48]} />
        <Satin color={AMBER} />
      </mesh>
      {[-1.24, 1.24].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[1.02, 1.02, 0.17, 72]} />
          <Satin color={MINT} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5
        return (
          <mesh key={i} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
            <cylinderGeometry args={[0.045, 0.045, 2.4, 20]} />
            <Satin color={INK} />
          </mesh>
        )
      })}
    </group>
  )
}

// --- Stack: literally one -------------------------------------------------

export const Servers = ({ still }) => {
  const lights = useRef([])

  useFrame(({ clock }) => {
    if (still) return
    lights.current.forEach((light, i) => {
      if (light) light.emissiveIntensity = Math.sin(clock.elapsedTime * (1.6 + i * 0.37) + i * 2) > -0.3 ? 1.1 : 0.1
    })
  })

  return (
    <group>
      {[MINT, BLUE, PINK].map((tone, row) => (
        <group key={tone} position={[0, 0.88 - row * 0.88, 0]}>
          <RoundedBox args={[2.5, 0.7, 1.7]} radius={0.1} smoothness={6}>
            <Glass tone={tone} />
          </RoundedBox>
          <RoundedBox args={[2.2, 0.44, 0.06]} radius={0.028} position={[0, 0, 0.86]}>
            <Satin color={INK} />
          </RoundedBox>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[-0.9 + i * 0.2, 0, 0.91]}>
              <sphereGeometry args={[0.055, 20, 14]} />
              <meshStandardMaterial {...OPAQUE}
                ref={(el) => (lights.current[row * 3 + i] = el)}
                color={tone}
                emissive={tone}
                emissiveIntensity={0.9}
              />
            </mesh>
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[0.1 + i * 0.14, 0, 0.9]}>
              <boxGeometry args={[0.05, 0.26, 0.02]} />
              <meshStandardMaterial {...OPAQUE} color="#6f817a" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

// --- Contact: a paper plane, sent -----------------------------------------

const facet = (points) => {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  g.computeVertexNormals()
  return g
}

const NOSE = [1.6, 0, 0]
const KEEL = [-0.95, -0.62, 0]
const FOLD = { l: [-1.15, 0.06, -0.12], r: [-1.15, 0.06, 0.12] }
const WING = { l: [-1.3, 0.3, -1.25], r: [-1.3, 0.3, 1.25] }

export const PaperPlane = () => {
  const { wings, body } = useMemo(
    () => ({
      wings: facet([NOSE, FOLD.l, WING.l, NOSE, WING.r, FOLD.r]),
      body: facet([NOSE, KEEL, FOLD.l, NOSE, FOLD.r, KEEL]),
    }),
    []
  )
  useEffect(
    () => () => {
      wings.dispose()
      body.dispose()
    },
    [wings, body]
  )

  return (
    <group>
      <group rotation={[0.75, -0.35, 0.42]} position={[0.15, 0.3, 0]}>
        <mesh geometry={wings}>
          <Satin color={PAPER} />
        </mesh>
        <mesh geometry={body}>
          <Satin color={PINK} />
        </mesh>
      </group>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-1.0 - i * 0.1 + i * i * 0.028, -0.62 - i * 0.14, 0]}>
          <sphereGeometry args={[0.05 - i * 0.004, 16, 12]} />
          <Satin color={i % 2 ? BLUE : MINT} />
        </mesh>
      ))}
    </group>
  )
}

// --- Only shown from the Stack filter ----------------------------------------

/** Reekon Security: an internship spent on an LLM chat, behind a private network. */
export const SecureChat = () => (
  <group position={[0, 0.1, 0]}>
    <RoundedBox args={[2.5, 1.6, 0.5]} radius={0.24} smoothness={8} position={[0, 0.25, 0]}>
      <Satin color="#8d95ea" />
    </RoundedBox>
    <mesh position={[-0.72, -0.68, 0]} rotation={[Math.PI, 0, 0.35]}>
      <coneGeometry args={[0.28, 0.62, 28]} />
      <Satin color="#8d95ea" />
    </mesh>
    {[-0.78, -0.3, 0.18].map((x) => (
      <mesh key={x} position={[x, 0.3, 0.26]}>
        <sphereGeometry args={[0.15, 28, 20]} />
        <Satin color={PAPER} />
      </mesh>
    ))}
    <group position={[0.92, -0.42, 0.42]}>
      <mesh position={[0, 0.42, 0]}>
        <torusGeometry args={[0.26, 0.07, 18, 48]} />
        <Satin color="#c9d2cf" />
      </mesh>
      <RoundedBox args={[0.86, 0.7, 0.36]} radius={0.12} smoothness={6}>
        <Satin color={AMBER} />
      </RoundedBox>
      <mesh position={[0, 0.05, 0.18]}>
        <sphereGeometry args={[0.09, 24, 18]} />
        <Satin color={INK} />
      </mesh>
      <RoundedBox args={[0.07, 0.24, 0.06]} radius={0.028} position={[0, -0.1, 0.18]}>
        <Satin color={INK} />
      </RoundedBox>
    </group>
  </group>
)

/** This site: a browser window with the piano roll in it. */
export const BrowserWindow = () => (
  <group>
    <RoundedBox args={[2.7, 2, 0.26]} radius={0.12} smoothness={6}>
      <Satin color={PAPER} />
    </RoundedBox>
    <RoundedBox args={[2.7, 0.4, 0.3]} radius={0.12} smoothness={6} position={[0, 0.8, 0]}>
      <Satin color={MINT} />
    </RoundedBox>
    {[PINK, AMBER, PAPER].map((color, i) => (
      <mesh key={color} position={[-1.12 + i * 0.2, 0.8, 0.16]}>
        <sphereGeometry args={[0.065, 24, 18]} />
        <Satin color={color} />
      </mesh>
    ))}
    {[
      [-0.85, 0.32, 0.6, MINT],
      [0.1, 0.32, 0.8, BLUE],
      [-0.4, 0, 0.9, PINK],
      [0.8, 0, 0.5, AMBER],
      [-0.75, -0.32, 0.5, BLUE],
      [0.35, -0.32, 1, MINT],
      [-0.2, -0.64, 0.7, AMBER],
      [0.8, -0.64, 0.5, PINK],
    ].map(([x, y, w, color]) => (
      <RoundedBox key={`${x} ${y}`} args={[w, 0.2, 0.12]} radius={0.05} position={[x, y, 0.16]}>
        <Satin color={color} />
      </RoundedBox>
    ))}
  </group>
)
