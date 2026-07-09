const Logo = ({ className = 'text-[17px]' }: { className?: string }) => (
  <span className={`font-bold tracking-tight text-gag-text select-none ${className}`}>
    Meme<span className="text-gag-accent">Board</span>
  </span>
);

export default Logo;
