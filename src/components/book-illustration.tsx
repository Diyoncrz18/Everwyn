import { LEFT_PAGE, RIGHT_PAGE } from "@/components/logo";

const LINES = ["Catat kas", "Meeting klien", "Kirim proposal", "Tulis ide"];

/** The Everwyn mark as an open book, with a checklist on its right page. */
export function BookIllustration({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="10 10 100 100" className={className}>
      <path d={LEFT_PAGE} fill="#fff" />
      <path d={RIGHT_PAGE} fill="#aebbff" />
      {/* Slants the checklist along the right page. */}
      <g transform="matrix(1 -0.884 0 1 62.5 52)" stroke="#2743e3">
        {LINES.map((line, index) => (
          <g key={line} transform={`translate(6 ${9 + index * 12})`}>
            <rect width="5" height="5" rx="1" fill="none" strokeWidth="0.7" />
            {index < LINES.length - 1 && (
              <path d="m1.2 2.6 1 1 1.7-2.1" fill="none" strokeWidth="0.8" />
            )}
            <text x="8" y="3.9" fontSize="4.2" fill="#2743e3" stroke="none">
              {line}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
