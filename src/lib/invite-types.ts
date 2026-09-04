export type EventKind = "Mehendi" | "Haldi" | "Sangeet" | "Wedding" | "Reception";

export interface InviteEvent {
  id: string;
  kind: EventKind;
  date: string; // ISO date YYYY-MM-DD
  time: string; // HH:mm
  venue: string;
  address: string;
  mapUrl?: string;
  note?: string;
}

export interface GalleryPhoto {
  id: string;
  url: string;
  caption?: string;
}

export interface InviteData {
  brideName: string;
  groomName: string;
  tagline: string;
  heroPhoto?: string;
  weddingDate?: string; // ISO
  events: InviteEvent[];
  gallery: GalleryPhoto[];
}

export const defaultInviteData: InviteData = {
  brideName: "Priya",
  groomName: "Rahul",
  tagline: "Together with our families, we invite you to celebrate our wedding",
  weddingDate: "",
  events: [
    {
      id: "ev-mehendi",
      kind: "Mehendi",
      date: "",
      time: "16:00",
      venue: "Family Residence",
      address: "",
    },
    {
      id: "ev-wedding",
      kind: "Wedding",
      date: "",
      time: "19:30",
      venue: "",
      address: "",
    },
  ],
  gallery: [],
};
