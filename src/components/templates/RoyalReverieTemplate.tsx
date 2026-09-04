import { MapPin, Calendar, Clock } from "lucide-react";
import type { InviteData } from "@/lib/invite-types";

interface Props {
  data: InviteData;
}

function formatDate(iso: string) {
  if (!iso) return "TBA";
  try {
    return new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return iso;
  }
}

function initials(a: string, b: string) {
  return `${a?.[0] ?? ""}${b?.[0] ?? ""}`.toUpperCase();
}

const GOLD = "#c9a84c";
const NAVY = "#0a1840";
const NAVY_2 = "#0f1f52";

export function RoyalReverieTemplate({ data }: Props) {
  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden text-[#f5e9c8]"
      style={{
        background: `linear-gradient(180deg, ${NAVY} 0%, ${NAVY_2} 100%)`,
        fontFamily: "'Cormorant Garamond', serif",
      }}
    >
      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center px-6">
        {/* gold center seam */}
        <div
          className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px]"
          style={{ background: `linear-gradient(180deg, transparent, ${GOLD}, transparent)` }}
        />
        {/* corner ornaments */}
        {["top-6 left-6", "top-6 right-6", "bottom-6 left-6", "bottom-6 right-6"].map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} h-20 w-20 border-2 border-[${GOLD}] opacity-70`}
            style={{
              borderColor: GOLD,
              borderImage: `linear-gradient(135deg, ${GOLD}, transparent) 1`,
            }}
          />
        ))}

        <div className="relative z-10 text-center max-w-2xl">
          <p
            className="uppercase tracking-[0.5em] text-xs"
            style={{ color: GOLD, fontFamily: "'Cinzel', serif" }}
          >
            The Wedding of
          </p>

          <div
            className="mx-auto mt-10 mb-10 h-32 w-32 rounded-full flex items-center justify-center text-3xl"
            style={{
              border: `1.5px solid ${GOLD}`,
              fontFamily: "'Cinzel', serif",
              color: GOLD,
              letterSpacing: "0.15em",
            }}
          >
            {initials(data.brideName, data.groomName)}
          </div>

          <h1
            className="text-4xl sm:text-6xl leading-tight"
            style={{ fontFamily: "'Cinzel', serif", color: "#f5e9c8" }}
          >
            {data.brideName}
            <span className="block text-2xl sm:text-3xl my-3 italic" style={{ color: GOLD, fontFamily: "'Cormorant Garamond', serif" }}>
              &amp;
            </span>
            {data.groomName}
          </h1>

          <div className="my-8 mx-auto h-px w-24" style={{ background: GOLD }} />

          <p className="italic text-base sm:text-lg opacity-90 max-w-lg mx-auto">{data.tagline}</p>
          {data.weddingDate && (
            <p
              className="mt-8 uppercase tracking-[0.4em] text-sm"
              style={{ color: GOLD, fontFamily: "'Cinzel', serif" }}
            >
              {formatDate(data.weddingDate)}
            </p>
          )}
        </div>
      </section>

      {/* Events */}
      <section className="py-20 px-6 max-w-4xl mx-auto">
        <h2
          className="text-center text-3xl sm:text-4xl uppercase tracking-[0.3em]"
          style={{ color: GOLD, fontFamily: "'Cinzel', serif" }}
        >
          Celebrations
        </h2>
        <div className="my-8 mx-auto h-px w-24" style={{ background: GOLD }} />

        <div className="space-y-4">
          {data.events.map((ev) => (
            <article
              key={ev.id}
              className="rounded-sm p-6 flex flex-col sm:flex-row gap-4 sm:items-center"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: `1px solid ${GOLD}33`,
              }}
            >
              <div className="sm:w-44 shrink-0">
                <h3
                  className="text-2xl uppercase tracking-[0.2em]"
                  style={{ color: GOLD, fontFamily: "'Cinzel', serif" }}
                >
                  {ev.kind}
                </h3>
                <p className="text-sm mt-1 opacity-80">{formatDate(ev.date)}</p>
              </div>
              <div className="flex-1 text-sm space-y-1.5 opacity-90">
                {ev.time && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5" style={{ color: GOLD }} /> {ev.time}
                  </div>
                )}
                {(ev.venue || ev.address) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 mt-0.5" style={{ color: GOLD }} />
                    <div>
                      <div className="font-medium">{ev.venue}</div>
                      {ev.address && <div className="opacity-70">{ev.address}</div>}
                    </div>
                  </div>
                )}
                {ev.note && <p className="italic opacity-80">{ev.note}</p>}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Gallery */}
      {data.gallery.length > 0 && (
        <section className="py-20 px-6 max-w-5xl mx-auto">
          <h2
            className="text-center text-3xl sm:text-4xl uppercase tracking-[0.3em]"
            style={{ color: GOLD, fontFamily: "'Cinzel', serif" }}
          >
            Moments
          </h2>
          <div className="my-8 mx-auto h-px w-24" style={{ background: GOLD }} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {data.gallery.map((p) => (
              <figure
                key={p.id}
                className="aspect-square overflow-hidden"
                style={{ border: `1px solid ${GOLD}55` }}
              >
                <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              </figure>
            ))}
          </div>
        </section>
      )}

      <footer className="text-center py-12 px-6">
        <Calendar className="hidden" />
        <p
          className="text-2xl uppercase tracking-[0.4em]"
          style={{ color: GOLD, fontFamily: "'Cinzel', serif" }}
        >
          {initials(data.brideName, data.groomName)}
        </p>
        <p className="text-xs mt-3 opacity-60">With grace and gratitude</p>
      </footer>
    </div>
  );
}
