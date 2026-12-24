// The site's mark: a cushion cut from above, its table and the facets round it.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M14 5h20l9 9v20l-9 9H14l-9-9V14z" />
        <path d="M24 12l8.500 3.500L36 24l-3.500 8.500L24 36l-8.500-3.500L12 24l3.500-8.500z" />
        <path d="M14 5l10 7 10-7M43 14l-7 10 7 10M34 43l-10-7-10 7M5 34l7-10-7-10" />
      </g>
    </svg>
  )
}
