"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Component, useEffect, useRef } from "react"
import Products from "../journey/world/Products"
import { getRide } from "../journey/store"
import { SHAPES } from "../journey/world/shapes"

// The playground's stage: the product kit's own scene part (world/Products.js, with forms.js,
// finish.js and studio.js under it), handed one product, in a canvas of its own the size of
// the window. The product is framed into the box the page keeps for it (`frame`), so the kit's
// drag, which reads the pointer against the window, lands on it.
//
// It turns slowly by the scene's clock; reduced motion holds the turn. A picture is drawn only
// when something moved: while it turns, or when the store says something stirred (a drag, a key,
// a picture arriving: store.js `stirred`).

const TURN = 0.32 // radians a second

function Rig({ form, frame, still }) {
  const { camera, invalidate, size } = useThree()
  const shape = SHAPES[form]
  const height = productHeight(form)
  // Framed into the page's box: far enough back that it fills about three quarters of it, and
  // the picture shifted so the box's middle is the product's.
  useEffect(() => {
    const fit = () => {
      const box = frame.current?.getBoundingClientRect()
      if (!box || !box.width || !box.height) return
      const across = (height * Math.max(shape.size[0], shape.size[2])) / shape.size[1]
      const span = 2 * Math.tan((camera.fov * Math.PI) / 360)
      const fill = 0.8
      const distance = Math.max((height * size.height) / (fill * box.height * span), (across * 1.15 * size.height) / (fill * box.width * span)) + across / 2
      camera.position.set(0, height * 0.62 + distance * 0.12, distance)
      camera.lookAt(0, height * 0.5, 0)
      camera.setViewOffset(size.width, size.height, size.width / 2 - (box.left + box.width / 2), size.height / 2 - (box.top + box.height / 2), size.width, size.height)
      camera.updateProjectionMatrix()
      invalidate()
    }
    fit()
    const watcher = new ResizeObserver(fit)
    watcher.observe(frame.current)
    return () => watcher.disconnect()
  }, [camera, frame, size, height, shape, invalidate])

  // Drawn only when due: always while it turns, else when the store was stirred.
  useEffect(() => {
    let seen = -1
    let tick = requestAnimationFrame(function check() {
      const stirred = getRide().stirred
      if (!still || stirred !== seen) invalidate()
      seen = stirred
      tick = requestAnimationFrame(check)
    })
    return () => cancelAnimationFrame(tick)
  }, [still, invalidate])

  return null
}

// How tall the product stands, in metres: the tallest form a metre, a wide one (a laptop) less,
// so each fills the box about as much.
export const productHeight = (form) => {
  const [width, height] = SHAPES[form].size
  return Math.min(1, height / width)
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

// `product`: a PRODUCTS entry (world/Products.js). Changing it builds the product afresh.
export default function PlayStage({ product, frame, lite, still, onFailure }) {
  return (
    <div className="play-canvas" aria-hidden="true">
      <Boundary onFailure={onFailure}>
        <Canvas
          flat
          frameloop="demand"
          dpr={lite ? [1, 1.25] : [1, 1.75]}
          gl={{ antialias: !lite, alpha: true, powerPreference: "high-performance" }}
          camera={{ fov: 30, near: 0.05, far: 60 }}
          onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onFailure)}
        >
          <Rig form={product.form} frame={frame} still={still} />
          <TurnGroup still={still}>
            <Products key={JSON.stringify(product)} world={{ PRODUCTS: [product] }} lite={lite} />
          </TurnGroup>
        </Canvas>
      </Boundary>
    </div>
  )
}


// The slow turn, by the scene's clock. Held while the visitor holds it, and in reduced motion.
function TurnGroup({ still, children }) {
  const group = useRef(null)
  useFrame((_, delta) => {
    if (!still && document.documentElement.dataset.journeyGrab !== "held") group.current.rotation.y += Math.min(delta, 0.1) * TURN
  })
  return <group ref={group}>{children}</group>
}
