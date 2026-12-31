export function CheckSkinLogo({
  size = 32,
  showWordmark = false,
  wordmarkClassName = "text-lg font-bold tracking-tight text-zinc-900",
}: {
  size?: number;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="32" cy="30" r="17" fill="#F5E6DC" />
        <path
          d="M32 7C26.5 14 23 22.5 23 30C23 35.5 26.8 40 32 42.5C37.2 40 41 35.5 41 30C41 22.5 37.5 14 32 7Z"
          fill="#F2484F"
        />
        <path
          d="M32 18C28.5 23.5 26.5 29.5 26.5 34.2C26.5 37.5 28.8 40.2 32 41.8C35.2 40.2 37.5 37.5 37.5 34.2C37.5 29.5 35.5 23.5 32 18Z"
          fill="#FDECEE"
        />
        <path
          d="M32 22C29.7 26.2 28.6 30.8 28.6 34.2C28.6 36.4 30 38.2 32 39.2C34 38.2 35.4 36.4 35.4 34.2C35.4 30.8 34.3 26.2 32 22Z"
          fill="#F2484F"
        />
        <path
          d="M17 17C16.2 24.5 18 32 22.8 37.6C24.5 39.5 26.5 40.9 28.5 41.7C26.8 38.5 25.5 34.5 25.2 30.4C24.7 24.8 21.8 20.1 17 17Z"
          fill="#F2484F"
        />
        <path
          d="M47 17C42.2 20.1 39.3 24.8 38.8 30.4C38.5 34.5 37.2 38.5 35.5 41.7C37.5 40.9 39.5 39.5 41.2 37.6C46 32 47.8 24.5 47 17Z"
          fill="#F2484F"
        />
        <path
          d="M12.5 35.5C16.5 36.2 21.2 38.2 25.2 42.3C26.2 43.3 27 44.3 27.6 45.2C24.1 45.1 20.5 44.1 17.5 42C15 40.3 13.3 38 12.5 35.5Z"
          fill="#F2484F"
        />
        <path
          d="M51.5 35.5C50.7 38 49 40.3 46.5 42C43.5 44.1 39.9 45.1 36.4 45.2C37 44.3 37.8 43.3 38.8 42.3C42.8 38.2 47.5 36.2 51.5 35.5Z"
          fill="#F2484F"
        />
        <path
          d="M32 46C29.8 49.5 29.2 53.5 32 57C34.8 53.5 34.2 49.5 32 46Z"
          fill="#F2484F"
        />
        <path
          d="M27.8 44.8C24.5 46.2 22.3 48.8 21.6 52.3C24.7 51.7 27.4 49.7 28.9 46.7L27.8 44.8Z"
          fill="#F2484F"
        />
        <path
          d="M36.2 44.8L35.1 46.7C36.6 49.7 39.3 51.7 42.4 52.3C41.7 48.8 39.5 46.2 36.2 44.8Z"
          fill="#F2484F"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display whitespace-nowrap ${wordmarkClassName}`}>
          CheckSkin
        </span>
      )}
    </span>
  );
}

export function ProductIllustration({
  style,
  tintColor,
  label,
}: {
  style: "tube" | "pump" | "dropper" | "jar" | "milk";
  tintColor: string;
  label?: string;
}) {
  return (
    <div
      className="w-full h-full flex items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: tintColor }}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-24 h-24 drop-shadow-md"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {style === "milk" && (
          <g>
            <rect x="49" y="16" width="22" height="14" rx="4" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1.5" />
            <path d="M44 34C44 29 50 28 60 28C70 28 76 29 76 34L81 96C81.5 101 77.5 105 72.5 105H47.5C42.5 105 38.5 101 39 96L44 34Z" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="45" y="48" width="30" height="32" rx="4" fill="#EFF6FF" />
            <rect x="49" y="55" width="22" height="3" rx="1.5" fill="#1D4ED8" fillOpacity="0.65" />
            <rect x="51" y="62" width="18" height="2" rx="1" fill="#3B82F6" fillOpacity="0.45" />
            <rect x="53" y="68" width="14" height="2" rx="1" fill="#3B82F6" fillOpacity="0.35" />
          </g>
        )}
        {style === "jar" && (
          <g>
            <rect x="33" y="32" width="54" height="16" rx="5" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="30" y="47" width="60" height="50" rx="10" fill="#FFFFFF" fillOpacity="0.96" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="38" y="62" width="44" height="20" rx="3" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="1" />
            <rect x="44" y="68" width="22" height="3" rx="1.5" fill="#F2484F" fillOpacity="0.7" />
            <rect x="44" y="74" width="30" height="2" rx="1" fill="#71717A" fillOpacity="0.45" />
          </g>
        )}
        {style === "tube" && (
          <g>
            <path d="M35 20H85L76 92H44L35 20Z" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="35" y="18" width="50" height="6" rx="2" fill="#E4E4E7" />
            <rect x="48" y="92" width="24" height="13" rx="3" fill="#F4F4F5" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="45" y="42" width="30" height="28" rx="3" fill="#F4F4F5" fillOpacity="0.7" />
            <rect x="49" y="49" width="22" height="3" rx="1.5" fill="#18181B" fillOpacity="0.55" />
            <rect x="52" y="56" width="16" height="2" rx="1" fill="#71717A" fillOpacity="0.45" />
          </g>
        )}
        {style === "pump" && (
          <g>
            <path d="M55 18H73C75 18 76 19.5 76 21H52V28H64V18" stroke="#52525B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="50" y="28" width="20" height="10" rx="2" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="38" y="38" width="44" height="66" rx="10" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="45" y="54" width="30" height="30" rx="3" fill="#F0FDFA" />
            <rect x="49" y="62" width="22" height="3" rx="1.5" fill="#0F766E" fillOpacity="0.6" />
            <rect x="52" y="69" width="16" height="2" rx="1" fill="#0F766E" fillOpacity="0.4" />
          </g>
        )}
        {style === "dropper" && (
          <g>
            <path d="M55 14H65C66.6 14 68 15.3 68 17V29H52V17C52 15.3 53.3 14 55 14Z" fill="#27272A" />
            <rect x="48" y="29" width="24" height="8" rx="2" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="39" y="39" width="42" height="64" rx="9" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
            <rect x="44" y="55" width="32" height="30" rx="3" fill="#FFF1F2" />
            <rect x="49" y="63" width="22" height="3" rx="1.5" fill="#BE123C" fillOpacity="0.65" />
            <rect x="52" y="70" width="16" height="2" rx="1" fill="#BE123C" fillOpacity="0.4" />
          </g>
        )}
      </svg>
      {label && (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
