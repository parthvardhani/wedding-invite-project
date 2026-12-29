import { graceDemo } from "@/components/templates/grace/demo";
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
        <Link to="/templates" className="mt-4 inline-block text-primary underline">
          Browse all templates
        </Link>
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
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <p className="font-display text-lg sm:text-xl text-primary truncate">{t.name}</p>
          <Button disabled size="sm" title="Coming soon">
            Use this template
          </Button>
        </div>
      </div>
      {t.id === "timeless-grace" ? (
        <div style={{ "--tg-bar": "62px" } as React.CSSProperties}>
          <Template data={graceDemo} />
        </div>
      ) : (
        <div className="min-h-[calc(100vh-53px)] sm:bg-[#2A2322] sm:relative sm:flex sm:items-center sm:justify-center sm:py-6 sm:px-4 overflow-hidden">
          <div
            className="hidden sm:block absolute inset-0 bg-cover bg-center opacity-35 blur-3xl scale-110 pointer-events-none"
            style={{ backgroundImage: `url(${t.thumbnail})` }}
          />
          <div className="hidden sm:block absolute inset-0 bg-black/40 pointer-events-none" />

          <div className="relative z-10 w-full sm:w-[390px] sm:h-[calc(100vh-6.5rem)] sm:max-h-[844px] sm:rounded-[2.5rem] sm:border-[6px] sm:border-[#1E1A19] sm:shadow-2xl sm:overflow-y-auto sm:overflow-x-hidden sm:transform-gpu bg-background">
            <Template data={sampleInviteData} />
          </div>
        </div>
      )}
    </div>
  );
}
