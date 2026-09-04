import { useEffect, useState } from "react";
import { Heart, MapPin, Calendar, Clock } from "lucide-react";
import type { InviteData } from "@/lib/invite-types";
import heroFallback from "@/assets/wedding-hero.jpg";

interface Props {
  data: InviteData;
}

function formatDate(iso: string) {
  if (!iso) return "TBA";
  try {
    return new Date(iso).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  } catch {
    return iso;
  }
}

function useCountdown(iso?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000 * 60);
    return () => clearInterval(t);
  }, []);
  if (!iso) return null;
  const target = new Date(iso).getTime();
  if (isNaN(target)) return null;
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  return { days, hours };
}

export function RoyalMarigoldTemplate({ data }: Props) {
  const countdown = useCountdown(data.weddingDate);
  const hero = data.heroPhoto || heroFallback;

  return (
    <div className="bg-background text-foreground font-body">
      {/* Hero */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${hero})` }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/40 to-background/90" />
        <div className="relative z-10 text-center px-6 py-20 max-w-3xl">
          <p className="text-accent uppercase tracking-[0.4em] text-xs sm:text-sm mb-6">Save the Date</p>
          <h1 className="font-display text-5xl sm:text-7xl md:text-8xl text-primary leading-none">
            {data.brideName}
            <span className="block text-accent text-3xl sm:text-5xl my-3 italic font-normal">&amp;</span>
            {data.groomName}
          </h1>
          <div className="divider-ornament my-8 max-w-xs mx-auto">
            <Heart className="h-4 w-4" />
          </div>
          <p className="text-base sm:text-lg italic text-foreground/80 max-w-xl mx-auto">{data.tagline}</p>
          {data.weddingDate && (
            <p className="mt-6 font-display text-2xl text-primary">{formatDate(data.weddingDate)}</p>
          )}
          {countdown && countdown.days > 0 && (
            <div className="mt-8 inline-flex gap-6 px-6 py-4 rounded-lg bg-card/80 backdrop-blur border border-border shadow-[var(--shadow-elegant)]">
              <div className="text-center">
                <div className="font-display text-3xl text-primary">{countdown.days}</div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Days</div>
              </div>
              <div className="text-center">
                <div className="font-display text-3xl text-primary">{countdown.hours}</div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Hours</div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Events */}
      <section className="py-20 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-accent uppercase tracking-[0.3em] text-xs mb-3">Celebrations</p>
          <h2 className="font-display text-4xl sm:text-5xl text-primary">Wedding Events</h2>
          <div className="divider-ornament mt-6 max-w-[120px] mx-auto" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {data.events.length === 0 && (
            <p className="text-center text-muted-foreground col-span-full">No events added yet.</p>
          )}
          {data.events.map((ev) => (
            <article
              key={ev.id}
              className="rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-[var(--shadow-elegant)] transition-shadow"
            >
              <h3 className="font-display text-2xl text-primary">{ev.kind}</h3>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <Calendar className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                  <span>{formatDate(ev.date)}</span>
                </div>
                {ev.time && (
                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                    <span>{ev.time}</span>
                  </div>
                )}
                {(ev.venue || ev.address) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                    <div>
                      <div className="font-medium">{ev.venue}</div>
                      {ev.address && <div className="text-muted-foreground">{ev.address}</div>}
                    </div>
                  </div>
                )}
                {ev.note && <p className="italic text-muted-foreground pt-2">{ev.note}</p>}
                {ev.mapUrl && (
                  <a
                    href={ev.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-3 text-primary underline underline-offset-4 text-sm"
                  >
                    Open in Maps →
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Gallery */}
      {data.gallery.length > 0 && (
        <section className="py-20 px-6 max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-accent uppercase tracking-[0.3em] text-xs mb-3">Memories</p>
            <h2 className="font-display text-4xl sm:text-5xl text-primary">Our Story in Pictures</h2>
            <div className="divider-ornament mt-6 max-w-[120px] mx-auto" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {data.gallery.map((p) => (
              <figure key={p.id} className="overflow-hidden rounded-lg aspect-square bg-muted">
                <img
                  src={p.url}
                  alt={p.caption || `${data.brideName} & ${data.groomName}`}
                  loading="lazy"
                  className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </figure>
            ))}
          </div>
        </section>
      )}

      <footer className="text-center py-12 px-6 border-t border-border">
        <div className="divider-ornament max-w-[120px] mx-auto mb-6">
          <Heart className="h-4 w-4" />
        </div>
        <p className="font-display text-2xl text-primary">
          {data.brideName} &amp; {data.groomName}
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Made with ♥ on Shaadi Invite
        </p>
      </footer>
    </div>
  );
}
