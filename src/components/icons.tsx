import type { SVGProps } from "react";
import { SendHorizontal } from "lucide-react";

/**
 * Icon set backed by lucide-react (same library shadcn/ui uses), bundled at
 * build time — no runtime network requests. The previous hand-drawn icons
 * are kept in icons.legacy.tsx in case we want to revert.
 */
export {
  Globe as GlobeIcon,
  Compass as CompassIcon,
  MousePointerClick as PointerIcon,
  ArrowLeftRight as SwapIcon,
  OctagonAlert as AlertOctagonIcon,
  TriangleAlert as AlertTriangleIcon,
  Download as DownloadIcon,
  Play as PlayIcon,
  Mic as MicIcon,
  Clock as ClockIcon,
  RefreshCw as RefreshIcon,
  Activity as ActivityIcon,
  Zap as ZapIcon,
  Bug as BugOctIcon,
  Plus as PlusIcon,
  Trash2 as TrashIcon,
  Check as CheckIcon,
  ArrowLeft as ArrowLeftIcon,
  Link2 as LinkIcon,
  Search as SearchIcon,
  X as XIcon,
  Gauge as GaugeIcon,
  Terminal as ConsoleIcon,
  ChevronRight as ChevronRightIcon,
  Copy as CopyIcon,
  Camera as CameraIcon,
  Video as VideoIcon,
  Pause as PauseIcon,
  HelpCircle as HelpCircleIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Settings as SettingsIcon,
  SlidersHorizontal as FiltersIcon,
} from "lucide-react";

/** SendHorizontal's ink is visually left-heavy; a shifted viewBox recenters it optically. */
export function SendIcon(props: SVGProps<SVGSVGElement>) {
  return <SendHorizontal viewBox="-1.4 0 24 24" {...props} />;
}
