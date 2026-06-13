const EarthIcon = ({ className }: { className?: string }) => (
  <img
    src="/app-icon.png"
    alt="EARTH AI"
    className={`rounded-full object-cover ${className ?? 'w-8 h-8'}`}
  />
);

export default EarthIcon;
