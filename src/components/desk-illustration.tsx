export function DeskIllustration({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 240 150" className={className}>
      <rect x="20" y="112" width="200" height="7" rx="2" fill="#f97316" />
      <path d="M46 119v31M194 119v31" stroke="#9a3412" strokeWidth="6" />
      <rect x="74" y="44" width="92" height="62" rx="6" fill="#27272a" />
      <rect x="80" y="50" width="80" height="50" rx="2" fill="#fafafa" />
      <path
        d="M90 92V80M102 92V72M114 92V76M126 92V64M138 92V70M150 92V58"
        stroke="#18181b"
        strokeWidth="6"
      />
      <path d="M62 106h116l6 6H56z" fill="#52525b" />
      <path d="M190 94h16v14a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="#b45309" />
      <path
        d="M206 98h4a4 4 0 0 1 0 8h-4M195 88v-6M201 88v-6"
        fill="none"
        stroke="#b45309"
        strokeWidth="2.5"
      />
      <path d="M32 94h20l-3 18H35z" fill="#a1a1aa" />
      <path
        d="M42 94V66M42 84c-12 0-16-8-16-16 10 0 16 6 16 16zm0-8c0-12 6-18 16-18 0 12-6 18-16 18z"
        fill="#14b8a6"
        stroke="#0f766e"
        strokeWidth="1.5"
      />
    </svg>
  );
}
