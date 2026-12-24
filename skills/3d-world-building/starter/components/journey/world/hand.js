// The visitor's hand in the world: the line of sight under the pointer, and the last click. The
// scene works both out once a picture (Scene.js), and whatever answers the hand reads them: air
// that parts round the pointer and scatters from a click (Air.js `shy`), and a kit's own things
// (cut-outs round a product, the product itself).
//
// Nothing here asks for a picture: a pointer that moves and a click both keep the scene drawing
// for as long as their effect lasts (TAIL in store.js). A finger is not a pointer (it has no
// place between touches), so on a touch screen only the tap is felt. Reduced motion: neither.
import * as THREE from "three"

export const HAND = {
  eye: { value: new THREE.Vector3() }, // where the camera stands
  way: { value: new THREE.Vector3(0, 0, -1) }, // from the eye through the pointer, a little behind it
  live: { value: 0 }, // 0 to 1: a mouse is on the page
  knockEye: { value: new THREE.Vector3() }, // the same line for the last click
  knockWay: { value: new THREE.Vector3(0, 0, -1) },
  knockAge: { value: 99 }, // seconds since it fell
}

export const KNOCK = 1.6 // seconds a click's push takes to die away

// For a shader that includes HAND_GLSL: the same uniforms for every material, set once a picture.
export const handUniforms = () => ({ uHandEye: HAND.eye, uHandWay: HAND.way, uHandLive: HAND.live, uKnockEye: HAND.knockEye, uKnockWay: HAND.knockWay, uKnockAge: HAND.knockAge })

// How far a point `p` of the world is moved by the hand. `shy` is how far it keeps from the line
// of sight under the pointer for each metre it is away from the eye (0.1: a tenth), so the gap
// round the pointer is the same size on screen near and far. A click throws what is within two
// and a half times that outward, and it comes back as the push dies away. `vary` is a number of
// the point's own, 0 to 1: no two are thrown quite as far, so a click scatters and does not
// draw a ring.
export const HAND_GLSL = /* glsl */ `
  uniform vec3 uHandEye;
  uniform vec3 uHandWay;
  uniform float uHandLive;
  uniform vec3 uKnockEye;
  uniform vec3 uKnockWay;
  uniform float uKnockAge;
  vec3 handAway(vec3 p, vec3 eye, vec3 way, float reach, out float near) {
    vec3 to = p - eye;
    float along = dot(to, way);
    vec3 off = to - way * along;
    float far = length(off);
    float rim = max(reach * along, 1e-4);
    near = along > 0.0 ? 1.0 - smoothstep(0.0, rim, far) : 0.0;
    // Dead on the line there is no way out to choose: straight up.
    return (far > 1e-4 ? off / far : vec3(0.0, 1.0, 0.0)) * rim;
  }
  vec3 handPush(vec3 p, float shy, float vary) {
    if (shy <= 0.0) return vec3(0.0);
    float near;
    vec3 push = vec3(0.0);
    if (uHandLive > 0.001) {
      vec3 out1 = handAway(p, uHandEye, uHandWay, shy, near);
      push += out1 * near * near * mix(0.55, 0.85, vary) * uHandLive;
    }
    if (uKnockAge < ${KNOCK.toFixed(1)}) {
      vec3 out2 = handAway(p, uKnockEye, uKnockWay, shy * 2.5, near);
      // Out in a seventh of a second and back over the next second: a pulse, not a jump.
      float u = uKnockAge / 0.14;
      push += out2 * near * mix(0.25, 0.85, vary) * u * exp(1.0 - u);
    }
    return push;
  }
`

// The same sum in JavaScript, for the tests and for anything the CPU moves by the hand.
const OFF = new THREE.Vector3()
export function handPush(p, shy, vary = 0.5, out = new THREE.Vector3()) {
  out.set(0, 0, 0)
  if (!(shy > 0)) return out
  const away = (eye, way, reach) => {
    OFF.copy(p).sub(eye)
    const along = OFF.dot(way)
    OFF.addScaledVector(way, -along)
    const far = OFF.length()
    const rim = Math.max(reach * along, 1e-4)
    const near = along > 0 ? 1 - THREE.MathUtils.smoothstep(far, 0, rim) : 0
    if (far > 1e-4) OFF.multiplyScalar(rim / far)
    else OFF.set(0, rim, 0)
    return near
  }
  if (HAND.live.value > 0.001) {
    const near = away(HAND.eye.value, HAND.way.value, shy)
    out.addScaledVector(OFF, near * near * (0.55 + 0.3 * vary) * HAND.live.value)
  }
  if (HAND.knockAge.value < KNOCK) {
    const near = away(HAND.knockEye.value, HAND.knockWay.value, shy * 2.5)
    const u = HAND.knockAge.value / 0.14
    out.addScaledVector(OFF, near * (0.25 + 0.6 * vary) * u * Math.exp(1 - u))
  }
  return out
}

// Once a picture, after the camera is placed: where the hand is now. `clock` is the scene's
// clock in seconds. A click is taken up once (the store keeps the last one until another falls).
const AIM = new THREE.Vector3()
let taken = null
let fell = -99
export function moveHand(camera, ride, clock, delta) {
  HAND.eye.value.copy(camera.position)
  AIM.set(ride.pointer[0], ride.pointer[1], 0.5).unproject(camera).sub(camera.position).normalize()
  // It follows the pointer a little behind, so a flick of the mouse sweeps the air and does not
  // jolt it; a pointer that has only just arrived is where it is.
  if (HAND.live.value < 0.01) HAND.way.value.copy(AIM)
  else HAND.way.value.lerp(AIM, 1 - Math.exp(-delta * 9)).normalize()
  HAND.live.value += ((ride.pointerLive && !ride.still ? 1 : 0) - HAND.live.value) * (1 - Math.exp(-delta * 5))
  if (ride.click && ride.click !== taken) {
    taken = ride.click
    if (!ride.still) {
      fell = clock
      HAND.knockEye.value.copy(camera.position)
      HAND.knockWay.value.set(ride.click[0], ride.click[1], 0.5).unproject(camera).sub(camera.position).normalize()
    }
  }
  // (Another scene's clock starts again from nothing, and that click is long over.)
  HAND.knockAge.value = clock < fell ? KNOCK : clock - fell
}
