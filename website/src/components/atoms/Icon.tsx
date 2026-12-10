import React from 'react';
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  Bell,
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  Flame,
  Home,
  Link2,
  List,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Minus,
  Monitor,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';

export type IconName =
  | 'home'
  | 'target'
  | 'barChart'
  | 'calendar'
  | 'clock'
  | 'mapPin'
  | 'link'
  | 'external'
  | 'bell'
  | 'edit'
  | 'plus'
  | 'minus'
  | 'check'
  | 'refresh'
  | 'sparkles'
  | 'shield'
  | 'list'
  | 'award'
  | 'bookmark'
  | 'flame'
  | 'alert'
  | 'chevronDown'
  | 'chevronRight'
  | 'send'
  | 'archive'
  | 'logIn'
  | 'logOut'
  | 'user'
  | 'lock'
  | 'mail'
  | 'monitor'
  | 'close';

const ICON_MAP = {
  home: Home,
  target: Target,
  barChart: BarChart3,
  calendar: Calendar,
  clock: Clock,
  mapPin: MapPin,
  link: Link2,
  external: ExternalLink,
  bell: Bell,
  edit: Edit3,
  plus: Plus,
  minus: Minus,
  check: Check,
  refresh: RefreshCw,
  sparkles: Sparkles,
  shield: ShieldCheck,
  list: List,
  award: Award,
  bookmark: Bookmark,
  flame: Flame,
  alert: AlertTriangle,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  send: Send,
  archive: Archive,
  logIn: LogIn,
  logOut: LogOut,
  user: User,
  lock: Lock,
  mail: Mail,
  monitor: Monitor,
  close: X,
} as const;

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

export const Icon: React.FC<IconProps> = ({ name, size = 14, className = '' }) => {
  const Comp = ICON_MAP[name] || Sparkles;
  return <Comp size={size} strokeWidth={2} className={`k-ico ${className}`.trim()} aria-hidden="true" />;
};
