import { DoubleSide } from 'three'

/**
 * The only two materials in the world, and it has to stay that way.
 *
 * Every different *kind* of material (clearcoat, iridescence, real glass, one
 * side or two) is another shader for the graphics card to compile, and each
 * compile froze the page while the stops were loading. Colour, roughness and
 * the like are free to vary; anything else belongs here, for everyone.
 * Models are put on them too, by shareShaders in TravelWorld.
 */
export const OPAQUE = { side: DoubleSide }
export const CLEAR = {
  side: DoubleSide,
  transparent: true,
  // Otherwise each clear thing is drawn twice, switching shaders in between.
  forceSinglePass: true,
  depthWrite: false,
}
