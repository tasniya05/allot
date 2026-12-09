import {
  Circle,
  Crown,
  Leaf,
  Moon,
  Pause,
  PawPrint,
  Star,
  Sun,
  type LucideProps,
} from 'lucide-react-native';
import { useThemePack } from '@/lib/themes/useThemePack';

export function CompanionWeightIcon(props: LucideProps) {
  const { id } = useThemePack();
  const Icon = id === 'pets' ? PawPrint : id === 'plants' ? Leaf : Circle;
  return <Icon {...props} />;
}
export function CompanionLeadIcon(props: LucideProps) {
  const { id } = useThemePack();
  const Icon = id === 'pets' ? Crown : id === 'plants' ? Sun : Star;
  return <Icon {...props} />;
}
export function CompanionRestIcon(props: LucideProps) {
  const { id } = useThemePack();
  const Icon = id === 'minimal' ? Pause : Moon;
  return <Icon {...props} />;
}
