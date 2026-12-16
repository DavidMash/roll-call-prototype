import {
  IconPaw, IconBatteryCharging, IconBomb, IconCampfire, IconClipboardHeart, IconCopy, IconCreditCard,
  IconCup, IconFirstAidKit, IconFlame, IconFlameFilled, IconHammer, IconIroningSteam,
  IconBook, IconMusic, IconBottle, IconReceiptTax, IconVolumeOff, IconClock, IconPlayerTrackPrev, IconRoute, IconSkull, IconVaccine,
} from '@tabler/icons-react';
import type { ItemType } from '../game/types';

/** One replaceable, code-owned vector mapping; item mechanics never depend on artwork. */
export const ITEM_ICON_COMPONENTS = {
  pelt: IconPaw,
  playbook: IconBook,
  whistle: IconMusic,
  fairyInABottle: IconBottle,
  taxEvasion: IconReceiptTax,
  silencer: IconVolumeOff,
  timeMachine: IconClock,
  littleInferno: IconFlame,
  batteryPack: IconBatteryCharging,
  emergencyPack: IconFirstAidKit,
  refreshment: IconCup,
  rewinder: IconPlayerTrackPrev,
  escapeRope: IconRoute,
  cherryBomb: IconBomb,
  lifeInsurance: IconClipboardHeart,
  hotIron: IconIroningSteam,
  discountCard: IconCreditCard,
  growthHormone: IconVaccine,
  cloneMachine: IconCopy,
  andresHammer: IconHammer,
  infernoLure: IconFlameFilled,
  hexerLure: IconSkull,
  firewood: IconCampfire,
} satisfies Record<ItemType, typeof IconFlame>;

export function ItemIcon({ type, size = 20, stroke = 1.8, className = '' }: {
  type: ItemType;
  size?: number;
  stroke?: number;
  className?: string;
}) {
  const Icon = ITEM_ICON_COMPONENTS[type];
  return <Icon className={`item-vector-icon ${className}`.trim()} size={size} stroke={stroke}
    aria-hidden="true" focusable="false" data-item-icon={type} />;
}
