import {
  Clapperboard,
  Film,
  Image as ImageIcon,
  MonitorPlay,
  Palette,
  PenTool,
  Share2,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Clapperboard,
  Film,
  Image: ImageIcon,
  MonitorPlay,
  Palette,
  PenTool,
  Share2,
  Sparkles,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon className={className} aria-hidden />;
}
