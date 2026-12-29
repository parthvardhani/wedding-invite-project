import { createFileRoute } from "@tanstack/react-router";
import { BloomingLotus } from "@/components/blooming-lotus/BloomingLotus";
import { defaultInviteData } from "@/lib/invite-types";

const preview = { ...defaultInviteData, groomName: "Kush", brideName: "Drashti" };
export const Route = createFileRoute("/blooming-lotus")({
  head: () => ({
    meta: [{ title: `Blooming Lotus — ${preview.groomName} & ${preview.brideName}` }],
  }),
  component: () => <BloomingLotus data={preview} />,
});
