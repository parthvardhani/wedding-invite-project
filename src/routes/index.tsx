import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Calendar, Camera, Heart, Share2, Sparkles } from "lucide-react";
import heroImg from "@/assets/wedding-hero.jpg";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  const loading = false;

  const startBuilding = () => {
    navigate({ to: "/templates" });
  };

  return (
    <div>
      {/* Nav */}
      <header className="absolute top-0 left-0 right-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link to="/" className="font-display text-2xl text-primary">Shaadi Invite</Link>
          <Link to="/templates" className="text-sm text-foreground/80 hover:text-primary transition-colors">
            Browse templates
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImg} alt="" className="h-full w-full object-cover" width={1536} height={1024} />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/20" />
        </div>
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-24 grid md:grid-cols-2 gap-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 px-3 py-1 text-xs uppercase tracking-wider text-primary mb-6">
              <Sparkles className="h-3 w-3" /> No signup • Free
            </div>
            <h1 className="font-display text-5xl sm:text-6xl md:text-7xl text-primary leading-[1.05]">
              Your wedding website,<br />
              <span className="italic text-accent">in 5 minutes.</span>
            </h1>
            <p className="mt-6 text-lg text-foreground/80 max-w-md">
              A beautiful invitation site for your shaadi — events schedule, photo gallery, and a shareable link for every guest. Built for Indian weddings.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="text-base">
                <Link to="/templates">Browse templates</Link>
              </Button>
              <Button size="lg" variant="outline" onClick={startBuilding} disabled={loading} className="text-base">
                Get started
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Edit any time with your secret link. No password needed.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-accent uppercase tracking-[0.3em] text-xs mb-3">Why Shaadi Invite</p>
            <h2 className="font-display text-4xl sm:text-5xl text-primary">Everything you need. Nothing you don't.</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Calendar, title: "Events Schedule", desc: "Mehendi, Haldi, Sangeet, Wedding, Reception — all in one place with maps." },
              { icon: Camera, title: "Photo Gallery", desc: "Upload your favourite memories. Mobile-perfect, lightbox-ready." },
              { icon: Share2, title: "Shareable Link", desc: "One link to send on WhatsApp. Looks beautiful on every phone." },
              { icon: Heart, title: "Made for Shaadi", desc: "Royal Marigold template designed for traditional Indian weddings." },
            ].map((f) => (
              <div key={f.title} className="rounded-xl bg-card border border-border p-6 shadow-sm">
                <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center text-primary mb-4">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl text-primary mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-secondary">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-display text-4xl sm:text-5xl text-primary">Ready to invite the world?</h2>
          <p className="mt-4 text-foreground/80">Start building your wedding website now. Takes less time than picking a sari.</p>
          <div className="mt-8">
            <Button asChild size="lg" className="text-base">
              <Link to="/templates">Browse templates</Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="text-center py-8 text-sm text-muted-foreground border-t border-border">
        Shaadi Invite — Made with ♥
      </footer>
    </div>
  );
}
