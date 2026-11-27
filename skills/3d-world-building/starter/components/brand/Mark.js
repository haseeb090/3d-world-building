// The site's mark: in the header, and large in the loader while the scene comes up. A stand-in:
// replace the drawing with the subject's own. The loader passes `animated` (draw yourself in)
// and `locked` (the scene is ready); a simple mark can ignore both.
export default function Mark({ className, animated, locked }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true" data-animated={animated || undefined} data-locked={locked || undefined}>
      <path d="M24 5 41 24 24 43 7 24Z" />
      <path d="M24 16 31 24 24 32 17 24Z" />
    </svg>
  )
}
