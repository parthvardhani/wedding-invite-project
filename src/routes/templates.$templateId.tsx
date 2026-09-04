import { createFileRoute, notFound, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TEMPLATES, getTemplate } from "@/lib/templates";
import { sampleInviteData } from "@/lib/sample-invite";
import { createInvite } from "@/lib/invites.functions";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/templates/$templateId")({
  loader: ({ params }) => {
    const t = TEMPLATES.find((x) => x.id === params.templateId);
    if (!t) throw notFound();
    return { templateId: t.id };
  },
  head: ({ loaderData }) => {
    const t = getTemplate(loaderData?.templateId);
    return {
      meta: [
        { title: `${t.name} — Wedding Template` },
        { name: "description", content: t.description },
        { property: "og:title", content: `${t.name} — Wedding Template` },
        { property: "og:description", content: t.description },
        { property: "og:image", content: t.thumbnail },
      ],
    };
  },
  component: TemplatePreviewPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center text-center px-6">
      <div>
        <h1 className="font-display text-4xl text-primary">Template not found</h1>
        <Link to="/templates" className="mt-4 inline-block text-primary underline">Browse all templates</Link>
      </div>
    </div>
  ),
});

function TemplatePreviewPage() {
  const { templateId } = Route.useParams();
  const t = getTemplate(templateId);
  const Template = t.component;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const useThis = async () => {
    setLoading(true);
    try {
      const { editToken } = await createInvite({ data: { templateId: t.id } });
      navigate({ to: "/edit/$token", params: { token: editToken } });
    } catch (e) {
      console.error(e);
      toast.error("Couldn't create invite. Try again.");
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/templates" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Templates
          </Link>
          <p className="font-display text-lg sm:text-xl text-primary truncate">{t.name}</p>
          <Button onClick={useThis} disabled={loading} size="sm">
            {loading ? "Creating…" : "Use this template"}
          </Button>
        </div>
      </div>
      <Template data={sampleInviteData} />
    </div>
  );
}
