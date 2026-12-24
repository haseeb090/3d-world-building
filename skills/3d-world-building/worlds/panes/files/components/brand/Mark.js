// The app's sign, in the header and in the loader: two panes, one behind the other.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <rect x="7" y="7" width="25" height="25" rx="7.5" fill="#1a60e6" fillOpacity="0.36" />
      <rect x="16" y="16" width="25" height="25" rx="7.5" fill="#1a60e6" />
    </svg>
  )
}
