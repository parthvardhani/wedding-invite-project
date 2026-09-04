import { useEffect, useState } from "react";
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

export function VintageRomanceTemplate({ data }: Props) {
  const [opened, setOpened] = useState(false);
  const heroDate = data.weddingDate ? formatDate(data.weddingDate) : "Save the Date";

  useEffect(() => {
    if (opened) document.body.style.overflow = "auto";
  }, [opened]);

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden text-[#fdf6ec]"
      style={{
        background:
          "repeating-linear-gradient(90deg, #6b0f1a 0, #6b0f1a 60px, #7d1827 60px, #7d1827 62px), radial-gradient(ellipse at top, #8b1f2f, #4a0a13)",
        fontFamily: "'Cormorant Garamond', serif",
      }}
    >
      {/* Curtain reveal */}
      {!opened && (
        <button
          onClick={() => setOpened(true)}
          className="fixed inset-0 z-50 flex items-center justify-center cursor-pointer group"
          style={{
            background:
              "repeating-linear-gradient(90deg, #6b0f1a 0, #6b0f1a 60px, #7d1827 60px, #7d1827 62px)",
          }}
          aria-label="Open invitation"
        >
          <div className="text-center px-8">
            <p
              className="text-3xl sm:text-5xl text-[#fce8c0]"
              style={{ fontFamily: "'Allura', cursive" }}
            >
              {data.brideName} &amp; {data.groomName}
            </p>
            <div className="my-6 mx-auto h-px w-32 bg-[#fce8c0]/60" />
            <p className="uppercase tracking-[0.4em] text-xs text-[#fce8c0]/80">Tap to open</p>
          </div>
        </button>
      )}

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-20">
        {/* Hero card */}
        <div className="relative bg-[#fdf6ec] text-[#6b0f1a] rounded-sm p-12 sm:p-16 shadow-2xl">
          <div className="absolute inset-3 border border-[#c9a84c]/60 pointer-events-none" />
          <div className="absolute inset-5 border border-[#c9a84c]/30 pointer-events-none" />

          <div className="text-center">
            <p className="uppercase tracking-[0.5em] text-[10px] sm:text-xs text-[#c9a84c]">
              Together with their families
            </p>
            <h1
              className="mt-8 text-5xl sm:text-7xl leading-[0.95]"
              style={{ fontFamily: "'Allura', cursive", color: "#6b0f1a" }}
            >
              {data.brideName}
            </h1>
            <p className="my-4 text-2xl sm:text-3xl italic text-[#c9a84c]">&amp;</p>
            <h1
              className="text-5xl sm:text-7xl leading-[0.95]"
              style={{ fontFamily: "'Allura', cursive", color: "#6b0f1a" }}
            >
              {data.groomName}
            </h1>
            <div className="my-8 mx-auto h-px w-24 bg-[#c9a84c]" />
            <p className="italic text-base sm:text-lg max-w-md mx-auto">{data.tagline}</p>
            <p className="mt-8 uppercase tracking-[0.3em] text-sm">{heroDate}</p>
          </div>
        </div>

        {/* Events */}
        <section className="mt-16">
          <h2
            className="text-center text-4xl sm:text-5xl text-[#fce8c0]"
            style={{ fontFamily: "'Allura', cursive" }}
          >
            Our Celebrations
          </h2>
          <div className="my-6 mx-auto h-px w-24 bg-[#fce8c0]/60" />
          <div className="grid sm:grid-cols-2 gap-5">
            {data.events.map((ev) => (
              <article
                key={ev.id}
                className="bg-[#fdf6ec] text-[#6b0f1a] rounded-sm p-6 relative"
              >
                <div className="absolute inset-2 border border-[#c9a84c]/40 pointer-events-none" />
                <h3 className="text-2xl" style={{ fontFamily: "'Allura', cursive" }}>
                  {ev.kind}
                </h3>
                <div className="mt-3 space-y-1.5 text-sm">
                  <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5" /> {formatDate(ev.date)}</div>
                  {ev.time && <div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" /> {ev.time}</div>}
                  {(ev.venue || ev.address) && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-3.5 w-3.5 mt-0.5" />
                      <div>
                        <div className="font-medium">{ev.venue}</div>
                        {ev.address && <div className="opacity-70">{ev.address}</div>}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Gallery */}
        {data.gallery.length > 0 && (
          <section className="mt-16">
            <h2
              className="text-center text-4xl sm:text-5xl text-[#fce8c0]"
              style={{ fontFamily: "'Allura', cursive" }}
            >
              Our Memories
            </h2>
            <div className="my-6 mx-auto h-px w-24 bg-[#fce8c0]/60" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {data.gallery.map((p) => (
                <figure
                  key={p.id}
                  className="aspect-[3/4] overflow-hidden bg-[#fdf6ec] p-2"
                >
                  <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                </figure>
              ))}
            </div>
          </section>
        )}

        <footer className="text-center mt-20 pb-4">
          <p className="text-3xl text-[#fce8c0]" style={{ fontFamily: "'Allura', cursive" }}>
            With love
          </p>
        </footer>
      </div>
    </div>
  );
}
