import type { ComponentType } from "react";
import type { InviteData } from "@/lib/invite-types";
import { RoyalMarigoldTemplate } from "@/components/RoyalMarigoldTemplate";
import { VintageRomanceTemplate } from "@/components/templates/VintageRomanceTemplate";
import { RoyalDoorTemplate } from "@/components/templates/RoyalDoorTemplate";
import { RoyalReverieTemplate } from "@/components/templates/RoyalReverieTemplate";
import { RoyalCinematicTemplate } from "@/components/templates/RoyalCinematicTemplate";
import marigoldThumb from "@/assets/thumb-marigold.jpg";
import vintageThumb from "@/assets/thumb-vintage.jpg";
import doorThumb from "@/assets/thumb-door.jpg";
import reverieThumb from "@/assets/thumb-reverie.jpg";
import cinematicThumb from "@/assets/thumb-cinematic.jpg";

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
    id: "royal-cinematic",
    name: "Nitin & Rita — Royal Cinematic",
    tagline: "Ultra-luxury cinematic experience with music & RSVP",
    description: "Ultra-luxury cinematic design — deep maroon, metallic gold mandalas, background music player, live countdown, and interactive RSVP.",
    thumbnail: cinematicThumb,
    component: RoyalCinematicTemplate,
  },
];

export function getTemplate(id: string | undefined): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
