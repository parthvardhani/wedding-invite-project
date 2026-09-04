import { useState } from "react";
import { MapPin, Calendar, Clock } from "lucide-react";
import type { InviteData } from "@/lib/invite-types";
import doorImg from "@/assets/thumb-door.jpg";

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

export function RoyalDoorTemplate({ data }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden"
      style={{
        background: "linear-gradient(180deg, #2ea69b 0%, #1c8077 100%)",
        fontFamily: "'Marcellus', serif",
        color: "#fdf6ec",
      }}
    >
      {/* Door cover */}
      <div className="relative h-screen w-full overflow-hidden flex items-center justify-center">
        <div
          className={`absolute inset-0 grid grid-cols-2 transition-transform duration-[1500ms] ease-in-out ${
            open ? "" : ""
          }`}
        >
          <div
            className="h-full w-full bg-cover bg-right transition-transform duration-[1500ms] ease-in-out"
            style={{
              backgroundImage: `url(${doorImg})`,
              backgroundSize: "200% 100%",
              backgroundPosition: "left",
              transform: open ? "translateX(-100%)" : "translateX(0)",
            }}
          />
          <div
            className="h-full w-full bg-cover bg-left transition-transform duration-[1500ms] ease-in-out"
            style={{
              backgroundImage: `url(${doorImg})`,
              backgroundSize: "200% 100%",
              backgroundPosition: "right",
              transform: open ? "translateX(100%)" : "translateX(0)",
            }}
          />
        </div>

        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="absolute inset-0 z-10 flex items-center justify-center"
            aria-label="Open the doors"
          >
            <div className="rounded-full bg-[#fdf6ec]/95 text-[#c2654a] px-6 py-3 text-xs uppercase tracking-[0.3em] shadow-2xl">
              Open the doors
            </div>
          </button>
        )}

        {open && (
          <div className="relative z-0 text-center px-6 pointer-events-none">
            <p className="uppercase tracking-[0.4em] text-xs text-[#fce8c0]">You are invited</p>
            <h1 className="mt-6 text-5xl sm:text-7xl text-[#fdf6ec]">
              {data.brideName}
              <span className="block my-4 text-3xl italic text-[#fce8c0]">&amp;</span>
              {data.groomName}
            </h1>
            <p className="mt-8 italic text-[#fce8c0]/90 max-w-md mx-auto">{data.tagline}</p>
            {data.weddingDate && (
              <p className="mt-6 uppercase tracking-[0.3em] text-sm text-[#fce8c0]">
                {formatDate(data.weddingDate)}
              </p>
            )}
          </div>
        )}
      </div>

      {open && (
        <div className="max-w-4xl mx-auto px-6 py-20">
          {/* Events */}
          <section>
            <h2 className="text-center text-4xl sm:text-5xl mb-2">Wedding Events</h2>
            <div className="mx-auto h-[2px] w-24 bg-[#c2654a] mb-12" />
            <div className="space-y-4">
              {data.events.map((ev) => (
                <article
                  key={ev.id}
                  className="rounded-2xl bg-[#fdf6ec]/95 text-[#1c8077] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8"
                >
                  <div className="sm:w-40 shrink-0">
                    <h3 className="text-3xl text-[#c2654a]">{ev.kind}</h3>
                    <p className="text-sm uppercase tracking-wider mt-1">{formatDate(ev.date)}</p>
                  </div>
                  <div className="flex-1 text-sm space-y-1">
                    {ev.time && <div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" />{ev.time}</div>}
                    {(ev.venue || ev.address) && (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-3.5 w-3.5 mt-0.5" />
                        <div>
                          <div className="font-medium">{ev.venue}</div>
                          {ev.address && <div className="opacity-70">{ev.address}</div>}
                        </div>
                      </div>
                    )}
                    {ev.note && <p className="italic opacity-80 pt-1">{ev.note}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Gallery */}
          {data.gallery.length > 0 && (
            <section className="mt-20">
              <h2 className="text-center text-4xl sm:text-5xl mb-2">Memories</h2>
              <div className="mx-auto h-[2px] w-24 bg-[#c2654a] mb-12" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {data.gallery.map((p) => (
                  <figure key={p.id} className="aspect-square overflow-hidden rounded-xl bg-[#fdf6ec]/20">
                    <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </figure>
                ))}
              </div>
            </section>
          )}

          <footer className="text-center mt-20">
            <p className="text-3xl">{data.brideName} &amp; {data.groomName}</p>
            <div className="mx-auto h-[2px] w-16 bg-[#c2654a] my-4" />
            <p className="text-xs uppercase tracking-[0.3em] opacity-80">With blessings</p>
          </footer>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Marcellus&display=swap');
      `}</style>
    </div>
  );
}
