/// <reference types="vite/client" />

declare module 'lucide-react' {
  import type { ComponentType, SVGProps } from 'react';
  export type LucideProps = SVGProps<SVGSVGElement> & {
    size?: string | number;
    strokeWidth?: string | number;
  };
  export const Backpack: ComponentType<LucideProps>;
  export const Coins: ComponentType<LucideProps>;
  export const Compass: ComponentType<LucideProps>;
  export const Flame: ComponentType<LucideProps>;
  export const ScrollText: ComponentType<LucideProps>;
  export const Settings: ComponentType<LucideProps>;
  export const Sparkles: ComponentType<LucideProps>;
  export const Swords: ComponentType<LucideProps>;
  export const Users: ComponentType<LucideProps>;
  export const Zap: ComponentType<LucideProps>;
  export const Crosshair: ComponentType<LucideProps>;
  export const ShieldAlert: ComponentType<LucideProps>;
  export const Skull: ComponentType<LucideProps>;
  export const Check: ComponentType<LucideProps>;
  export const Lock: ComponentType<LucideProps>;
  export const X: ComponentType<LucideProps>;
  export const ArrowUpCircle: ComponentType<LucideProps>;
  export const Shield: ComponentType<LucideProps>;
  export const CheckCircle2: ComponentType<LucideProps>;
  export const Gift: ComponentType<LucideProps>;
  export const MapPin: ComponentType<LucideProps>;
  export const AlertTriangle: ComponentType<LucideProps>;
  export const Monitor: ComponentType<LucideProps>;
  export const RotateCcw: ComponentType<LucideProps>;
  export const Smartphone: ComponentType<LucideProps>;
  export const Volume2: ComponentType<LucideProps>;
  export const VolumeX: ComponentType<LucideProps>;
}
