import type { ComponentType } from "react";
import type { InviteData } from "@/lib/invite-types";
import { RoyalMarigoldTemplate } from "@/components/RoyalMarigoldTemplate";
import { VintageRomanceTemplate } from "@/components/templates/VintageRomanceTemplate";
import { RoyalDoorTemplate } from "@/components/templates/RoyalDoorTemplate";
import { RoyalReverieTemplate } from "@/components/templates/RoyalReverieTemplate";
import marigoldThumb from "@/assets/thumb-marigold.jpg";
import vintageThumb from "@/assets/thumb-vintage.jpg";
import doorThumb from "@/assets/thumb-door.jpg";
import reverieThumb from "@/assets/thumb-reverie.jpg";

export interface TemplateMeta {
  id: string;
  name: string;
  tagline: string;
  description: string;
  thumbnail: string;
  component: ComponentType<{ data: InviteData }>;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "royal-marigold",
    name: "Royal Marigold",
    tagline: "Classic Indian, ivory & maroon",
    description: "Traditional ivory, maroon, and gold with serif typography. Perfect for a classic shaadi.",
    thumbnail: marigoldThumb,
    component: RoyalMarigoldTemplate,
  },
  {
    id: "vintage-romance",
    name: "Vintage Romance",
    tagline: "Crimson velvet & blush curtains",
    description: "Old-world romance — deep crimson with blush pleats and ivory script calligraphy.",
    thumbnail: vintageThumb,
    component: VintageRomanceTemplate,
  },
  {
    id: "royal-door",
    name: "Royal Door",
    tagline: "Teal & peach Rajasthani arch",
    description: "An ornate carved doorway that opens to reveal your invite. Inspired by Jaipur havelis.",
    thumbnail: doorThumb,
    component: RoyalDoorTemplate,
  },
  {
    id: "royal-reverie",
    name: "Royal Reverie",
    tagline: "Midnight navy & gold filigree",
    description: "Minimal regal design — midnight navy, gold center seam, and elegant monogram.",
    thumbnail: reverieThumb,
    component: RoyalReverieTemplate,
  },
];

export function getTemplate(id: string | undefined): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
