
/** Small files served as-is (no image service), so they appear even on a
 *  slow connection; NavigationLoader downloads them ahead of time. */
export const LOADER_IMAGES = { front: "/brand/logo-loader.webp", back: "/icons/icon-192.png" } as const;

const SIZES = {
  sm: { w: 72, label: "text-xs" },
  md: { w: 120, label: "text-sm" },
  lg: { w: 176, label: "text-sm" },
} as const;

interface LogoLoaderProps {
  /** Text under the logo; also what screen readers announce. */
  label?: string;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * Loading indicator: the logo spins in 3D like a coin (full logo on the
 * front, the red "M" bubble on the back), pausing on each face, with a
 * shadow that narrows as it turns edge-on. Pure CSS; works without JS.
 */
export function LogoLoader({ label = "Loading…", size = "md", className = "" }: LogoLoaderProps) {
  const { w, label: labelSize } = SIZES[size];
  const h = Math.round((w * 718) / 1022);
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="logo-loader" style={{ width: w, height: h }} aria-hidden="true">
        <div className="logo-loader__coin">
          <div className="logo-loader__face">
            {/* eslint-disable-next-line @next/next/no-img-element -- see LOADER_IMAGES */}
            <img src={LOADER_IMAGES.front} alt="" width={w} height={h} fetchPriority="high" className="h-full w-full object-contain" />
          </div>
          <div className="logo-loader__face logo-loader__face--back">
            {/* eslint-disable-next-line @next/next/no-img-element -- see LOADER_IMAGES */}
            <img src={LOADER_IMAGES.back} alt="" width={h} height={h} className="h-full w-auto" />
          </div>
        </div>
        <div className="logo-loader__shadow" />
      </div>
      <p className={`${labelSize} font-medium text-stone-500`}>
        {label}
      </p>
    </div>
  );
}
