import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TEMPLATES } from "@/lib/templates";
import { createInvite } from "@/lib/invites.functions";
import { toast } from "sonner";
import { ArrowRight, Eye } from "lucide-react";

export const Route = createFileRoute("/templates/")({
  head: () => ({
    meta: [
      { title: "Wedding Invitation Templates — Shaadi Invite" },
      { name: "description", content: "Browse beautiful wedding invitation templates and pick the one that matches your love story." },
      { property: "og:title", content: "Wedding Invitation Templates" },
      { property: "og:description", content: "Pick a template, customize it in minutes, share it with your guests." },
    ],
  }),
  component: TemplatesGallery,
});

function TemplatesGallery() {
  const navigate = useNavigate();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const useTemplate = async (templateId: string) => {
    setLoadingId(templateId);
    try {
      const { editToken } = await createInvite({ data: { templateId } });
      navigate({ to: "/edit/$token", params: { token: editToken } });
    } catch (e) {
      console.error(e);
      toast.error("Couldn't create invite. Try again.");
      setLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="font-display text-2xl text-primary">Shaadi Invite</Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-primary">← Back</Link>
        </div>
      </header>

      <section className="text-center px-6 pt-16 pb-10 bg-secondary/40">
        <p className="text-accent uppercase tracking-[0.3em] text-xs mb-3">Templates</p>
        <h1 className="font-display text-4xl sm:text-6xl text-primary">Wedding Invitation Templates</h1>
        <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
          Pick the design that matches your love story. Customize it in minutes.
        </p>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {TEMPLATES.map((t) => (
            <article
              key={t.id}
              className="group rounded-2xl bg-card border border-border overflow-hidden shadow-sm hover:shadow-[var(--shadow-elegant)] transition-all hover:-translate-y-1"
            >
              <Link
                to="/templates/$templateId"
                params={{ templateId: t.id }}
                className="block aspect-[3/4] overflow-hidden bg-muted relative"
              >
                <img
                  src={t.thumbnail}
                  alt={t.name}
                  loading="lazy"
                  width={768}
                  height={1024}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-6">
                  <span className="inline-flex items-center gap-2 rounded-full bg-background/95 text-primary text-xs font-medium px-4 py-2">
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </span>
                </div>
              </Link>
              <div className="p-5">
                <h2 className="font-display text-2xl text-primary">{t.name}</h2>
                <p className="text-sm text-muted-foreground mt-1">{t.tagline}</p>
                <div className="mt-4 flex gap-2">
                  <Button asChild variant="outline" size="sm" className="flex-1">
                    <Link to="/templates/$templateId" params={{ templateId: t.id }}>
                      Preview
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => useTemplate(t.id)}
                    disabled={loadingId === t.id}
                  >
                    {loadingId === t.id ? "Creating…" : (
                      <>Customize <ArrowRight className="h-3.5 w-3.5 ml-1" /></>
                    )}
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
