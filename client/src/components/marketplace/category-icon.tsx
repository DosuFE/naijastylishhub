import {
  Briefcase,
  Building2,
  Crown,
  Footprints,
  Gem,
  Heart,
  Layers,
  Moon,
  Palette,
  Scissors,
  Shirt,
  Sparkles,
  UserRound,
  Users,
  Wand2,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon names travel from the API as strings (`Category.iconName`), so they are
 * resolved against an explicit allow-list rather than a dynamic import.
 */
const icons: Record<string, LucideIcon> = {
  Briefcase,
  Building2,
  Crown,
  Footprints,
  Gem,
  Heart,
  Layers,
  Moon,
  Palette,
  Scissors,
  Shirt,
  Sparkles,
  UserRound,
  Users,
  Wand2,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name] ?? Sparkles;

  return <Icon className={className} />;
}
