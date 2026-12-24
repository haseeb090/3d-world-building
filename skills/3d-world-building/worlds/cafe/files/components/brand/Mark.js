// The bar's mark, in the header and in the loader: the machine's crest, a bean with the sun round it.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <path d="M24 3.5v5M24 39.500v5M3.500 24h5M39.500 24h5M9.500 9.500l3.500 3.500M35 35l3.500 3.500M9.500 38.500 13 35M35 13l3.500-3.500" />
        <ellipse cx="24" cy="24" rx="8" ry="11" transform="rotate(24 24 24)" />
        <path d="M27.800 14.600c-4 4.400-2.600 7-3.800 9.600s-4.600 4-3.900 9.200" />
      </g>
    </svg>
  )
}
