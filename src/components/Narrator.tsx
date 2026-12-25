/** A friendly Christmas narrator who "talks" while the text types */
export function Narrator({ talking, className = "" }: { talking: boolean; className?: string }) {
  return (
    <div className={`relative shrink-0 ${className}`} aria-hidden>
      <div className="narrator-bob h-full w-full overflow-hidden rounded-full bg-gradient-to-b from-[#31408f] to-[#161c4d] shadow-lg ring-2 ring-gold/80">
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle cx="50" cy="56" r="25" fill="#f6c7a1" />
          <path d="M22 45 Q34 6 66 16 Q84 22 84 44 Q76 32 66 36 L26 45 Z" fill="#e5383b" />
          <rect x="22" y="37" width="56" height="12" rx="6" fill="#fff" transform="rotate(-4 50 43)" />
          <circle cx="84" cy="46" r="8" fill="#fff" />
          <circle cx="41" cy="55" r="3" fill="#2b2140" />
          <circle cx="59" cy="55" r="3" fill="#2b2140" />
          <circle cx="34" cy="63" r="5" fill="#ff8fa3" opacity="0.65" />
          <circle cx="66" cy="63" r="5" fill="#ff8fa3" opacity="0.65" />
          <path d="M22 60 Q22 98 50 98 Q78 98 78 60 Q68 74 50 68 Q32 74 22 60 Z" fill="#fff" />
          <ellipse cx="50" cy="63" rx="6" ry="5" fill="#eea57f" />
          <path d="M34 70 Q42 64 50 70 Q58 64 66 70 Q58 78 50 73 Q42 78 34 70 Z" fill="#fff" stroke="#dbe3ff" strokeWidth="1" />
          <ellipse cx="50" cy="79" rx="6" ry={talking ? 4 : 1.4} fill="#8a1c3a" className={talking ? "narrator-mouth" : ""} />
        </svg>
      </div>
    </div>
  );
}
