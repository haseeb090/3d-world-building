// The street's mark: a bulb on its wire, drawn as one bent tube.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path d="M24 3v8m-5 0h10v4c0 4 7 6 7 14a12 12 0 0 1-24 0c0-8 7-10 7-14zm0 20 5-6 5 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
