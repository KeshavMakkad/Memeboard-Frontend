interface LogoProps {
  showWordmark?: boolean;
  size?: number;
}

const Logo = ({ showWordmark = true, size = 32 }: LogoProps) => (
  <div className="flex items-center gap-2.5 select-none">
    <span
      className="flex items-center justify-center rounded-xl bg-gag-accent text-white shadow-glow shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size * 0.6}
        height={size * 0.6}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 12h2l2-6 4 14 3-9 1.5 3H20" />
      </svg>
    </span>
    {showWordmark && (
      <span className="text-lg font-extrabold tracking-tight text-white">MemeBoard</span>
    )}
  </div>
);

export default Logo;
