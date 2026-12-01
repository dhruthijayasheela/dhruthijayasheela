import { useState } from 'react';
import { Sprout, Wheat, Flame, Droplets, Wrench, ShieldCheck, Package } from 'lucide-react';

interface MediaArtworkProps {
  src?: string;
  alt: string;
  title?: string;
  className?: string;
}

const SVG_PRESETS: Record<
  string,
  {
    bgClass: string;
    accentClass: string;
    label: string;
    Icon: typeof Sprout;
  }
> = {
  'svg:wheat': {
    bgClass: 'bg-amber-50',
    accentClass: 'text-amber-700',
    label: 'Golden Grain Lot',
    Icon: Wheat,
  },
  'svg:chilli': {
    bgClass: 'bg-red-50',
    accentClass: 'text-red-700',
    label: 'Sun-Cured Spices',
    Icon: Flame,
  },
  'svg:cardamom': {
    bgClass: 'bg-emerald-50',
    accentClass: 'text-emerald-800',
    label: 'Aromatic Spice Pod',
    Icon: Sprout,
  },
  'svg:seeds': {
    bgClass: 'bg-lime-50',
    accentClass: 'text-emerald-800',
    label: 'Certified Seeds',
    Icon: Sprout,
  },
  'svg:fertilizer': {
    bgClass: 'bg-stone-100',
    accentClass: 'text-emerald-800',
    label: 'Organic Soil Nutrition',
    Icon: Package,
  },
  'svg:tools': {
    bgClass: 'bg-neutral-100',
    accentClass: 'text-neutral-700',
    label: 'Forged Field Tools',
    Icon: Wrench,
  },
  'svg:protective': {
    bgClass: 'bg-emerald-50/70',
    accentClass: 'text-emerald-800',
    label: 'Field Safety Gear',
    Icon: ShieldCheck,
  },
  'svg:irrigation': {
    bgClass: 'bg-sky-50',
    accentClass: 'text-sky-800',
    label: 'Irrigation System',
    Icon: Droplets,
  },
  'svg:crop': {
    bgClass: 'bg-emerald-50',
    accentClass: 'text-emerald-800',
    label: 'Farm Harvest Lot',
    Icon: Sprout,
  },
};

export function MediaArtwork({ src, alt, title, className = 'w-full h-full' }: MediaArtworkProps) {
  const [failed, setFailed] = useState(false);

  const isSvgPreset = !src || src.startsWith('svg:') || failed;
  if (isSvgPreset) {
    const preset = SVG_PRESETS[src || 'svg:crop'] || SVG_PRESETS['svg:crop'];
    const Icon = preset.Icon;
    return (
      <div
        className={`${className} ${preset.bgClass} flex flex-col items-center justify-center p-6 text-center select-none border-b border-neutral-200/70`}
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-xl bg-white border border-neutral-200 flex items-center justify-center mb-3 shadow-xs">
          <Icon className={`w-6 h-6 ${preset.accentClass}`} />
        </div>
        <p className="text-xs font-medium text-neutral-600">{preset.label}</p>
        {title && (
          <p className="text-sm font-semibold text-[#14221B] mt-1 line-clamp-1 max-w-[200px]">
            {title}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
}
