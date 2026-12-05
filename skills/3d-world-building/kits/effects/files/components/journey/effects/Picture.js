import { asset } from "../asset"
import "./effects.css"

// A picture of the page's own that the scene draws where it lies (world/Pictures.js), so it can
// ripple under the pointer, lean with the scroll and arrive with a wipe. It is a real <figure>
// with a real <img>: what a search engine, a screen reader, a visitor with reduced motion and a
// browser without WebGL all get, and what shows whenever the picture is at rest.
//
//   <Picture src="/works/one.svg" alt="..." width={800} height={1000} caption="..." />
//
// The canvas is behind the page, so the figure must lie where the page is clear: on a bare
// panel, or in a window a sheet leaves, never on a sheet's own background (which would cover
// the scene's picture). Give the <img> its box in the site's stylesheet (a width, or an
// aspect-ratio with object-fit: cover); a border-radius is drawn too, a border or shadow is not.
//
// A second picture can lie under the first (before and after, the sketch and the finished piece,
// day and night), shown through a soft round lens that follows the pointer, or opens for a
// moment where a finger taps:
//
//   <Picture src="/works/one.jpg" under="/works/one-sketch.jpg" underAlt="..." lens={150} ... />
//
// `lens` is its radius in CSS px (0.28 of the picture's shorter side when not given). Where the
// scene does not draw the picture, the second one fades in while the picture is hovered or has
// the keyboard's focus. It is cut to the first one's box as `object-fit: cover` cuts it.
export default function Picture({ src, alt, width, height, caption, under, underAlt, lens, className = "" }) {
  const img = <img src={asset(src)} alt={alt} width={width} height={height} decoding="async" />
  return (
    <figure className={`journey-picture ${className}`.trim()} data-journey-picture="" data-journey-has-under={under ? "" : undefined} data-journey-lens={under ? lens : undefined}>
      {under ? (
        <span className="journey-picture__frame" tabIndex={0}>
          {img}
          <img data-journey-under="" src={asset(under)} alt={underAlt} width={width} height={height} decoding="async" loading="lazy" />
        </span>
      ) : (
        img
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
