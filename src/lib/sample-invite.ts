import type { InviteData } from "@/lib/invite-types";

export const sampleInviteData: InviteData = {
  brideName: "Aanya",
  groomName: "Vikram",
  tagline: "With the blessings of our families, we invite you to share in our joy",
  weddingDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString().slice(0, 10),
  events: [
    { id: "1", kind: "Mehendi", date: "", time: "16:00", venue: "Family Garden", address: "Jaipur, Rajasthan" },
    { id: "2", kind: "Sangeet", date: "", time: "19:00", venue: "Hotel Rambagh", address: "Bhawani Singh Rd, Jaipur" },
    { id: "3", kind: "Wedding", date: "", time: "20:00", venue: "Rambagh Palace", address: "Jaipur, Rajasthan" },
    { id: "4", kind: "Reception", date: "", time: "20:00", venue: "Rambagh Lawns", address: "Jaipur, Rajasthan" },
  ],
  gallery: [],
};
