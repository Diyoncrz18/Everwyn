import { LEFT_PAGE, RIGHT_PAGE } from "@/components/logo";

const LINE_WIDTHS = [20, 26, 23, 15];

/** The Everwyn mark as an open book, with a checklist on its right page. */
export function BookIllustration({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="10 10 100 100" className={className}>
      <path d={LEFT_PAGE} fill="#fff" />
      <path d={RIGHT_PAGE} fill="#aebbff" />
      {/* Slants the checklist along the right page. */}
      <g
        transform="matrix(1 -0.884 0 1 62.5 52)"
        fill="none"
        stroke="#2743e3"
        strokeLinecap="round"
      >
        {LINE_WIDTHS.map((width, index) => (
          <g key={width} transform={`translate(6 ${9 + index * 12})`}>
            <rect width="5" height="5" rx="1" strokeWidth="0.7" />
            {index < LINE_WIDTHS.length - 1 && (
              <path d="m1.2 2.6 1 1 1.7-2.1" strokeWidth="0.8" />
            )}
            <path d={`M10 2.5h${width}`} strokeWidth="1.6" />
          </g>
        ))}
      </g>
    </svg>
  );
}
