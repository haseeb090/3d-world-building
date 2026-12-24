// The site's mark: the stone lantern on the way up.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d="M24 2.5a2.6 2.6 0 0 1 1.3 4.9C28.5 12.5 35 15.5 43 16.5c-.8 2.6-2.4 4-4.5 4h-29c-2.1 0-3.7-1.4-4.5-4 8-1 14.5-4 17.7-9.1A2.6 2.6 0 0 1 24 2.5zM14 22.5h20v10H14zM19.5 24.5v6h9v-6zM10.5 34.5h27L35 38H13zM20 38h8v4h-8zM13 42h22l2 3.5H11z" />
      <path fill="var(--j-accent, currentColor)" d="M19.5 24.5h9v6h-9z" />
    </svg>
  )
}
