import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { getTemplate } from "@/lib/templates";
import { getPublicInvite } from "@/lib/invites.functions";

export const Route = createFileRoute("/i/$slug")({
  loader: async ({ params }) => {
    const { invite } = await getPublicInvite({ data: { slug: params.slug } });
    if (!invite) throw notFound();
    return { invite };
  },
  head: ({ loaderData }) => {
    const names = loaderData?.invite
      ? `${loaderData.invite.data.brideName} & ${loaderData.invite.data.groomName}`
      : "Wedding Invitation";
    return {
      meta: [
        { title: `${names} — Wedding Invitation` },
        { name: "description", content: loaderData?.invite?.data.tagline ?? "You're invited to our wedding." },
        { property: "og:title", content: names },
        { property: "og:description", content: loaderData?.invite?.data.tagline ?? "" },
        ...(loaderData?.invite?.data.heroPhoto
          ? [{ property: "og:image", content: loaderData.invite.data.heroPhoto }]
          : []),
      ],
    };
  },
  component: PublicInvitePage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <h1 className="font-display text-5xl text-primary">Invitation not found</h1>
        <p className="mt-3 text-muted-foreground">This wedding invite doesn't exist or has been unpublished.</p>
        <Link to="/" className="mt-6 inline-block text-primary underline">Create your own</Link>
      </div>
    </div>
  ),
});

function PublicInvitePage() {
  const { invite } = Route.useLoaderData();
  const Template = getTemplate(invite.templateId).component;
  return <Template data={invite.data} />;
}
