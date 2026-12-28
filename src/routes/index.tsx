import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { TEMPLATES } from "@/lib/templates";
import { createInvite } from "@/lib/invites.functions";
import { sampleGlyphContours, type GlyphSamplingResult } from "@/lib/sample-text-points";
import { ThreeFlowers } from "@/components/hero-flowers/ThreeFlowers";
import {
  SamplingDebugOverlay,
  type DebugLayers,
} from "@/components/hero-flowers/SamplingDebugOverlay";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Cake,
  Church,
  Gem,
  Heart,
  Home,
  PartyPopper,
  Sparkles,
  Store,
} from "lucide-react";
import heroImg from "@/assets/wedding-hero.jpg";

export const Route = createFileRoute("/")({
  component: Landing,
});

const OCCASIONS = [
  {
    id: "weddings",
    label: "Weddings",
    icon: Heart,
    eyebrow: "YOU'RE WARMLY INVITED",
    title: "Weddings",
    subtitle: "The beginning of forever.",
    note: "The first little detail of a very big day.",
  },
  {
    id: "engagements",
    label: "Engagements",
    icon: Gem,
    eyebrow: "SAVE THE DATE",
    title: "Engagements",
    subtitle: "Two families, one celebration.",
    note: "Where the celebrations officially begin.",
  },
  {
    id: "birthdays",
    label: "Birthdays",
    icon: Cake,
    eyebrow: "CELEBRATE WITH US",
    title: "Birthdays",
    subtitle: "Another year, another story.",
    note: "An evening of warmth, music, and cake.",
  },
  {
    id: "housewarmings",
    label: "Housewarmings",
    icon: Home,
    eyebrow: "NEW BEGINNINGS",
    title: "Housewarmings",
    subtitle: "Our new home, your warm company.",
    note: "Blessings, chai, and open doors.",
  },
  {
    id: "communion",
    label: "Holy Communion",
    icon: Church,
    eyebrow: "WITH GRATITUDE",
    title: "Holy Communion",
    subtitle: "A sacred milestone of grace.",
    note: "Joined in prayer and celebration.",
  },
  {
    id: "get-togethers",
    label: "Get-togethers",
    icon: PartyPopper,
    eyebrow: "AN EVENING TOGETHER",
    title: "Get-togethers",
    subtitle: "Good food, old friends, long nights.",
    note: "No reason needed, just good company.",
  },
  {
    id: "corporate",
    label: "Corporate Events",
    icon: Building2,
    eyebrow: "OFFICIAL INVITATION",
    title: "Corporate Events",
    subtitle: "Milestones worth gathering for.",
    note: "Thoughtfully hosted, effortlessly shared.",
  },
  {
    id: "openings",
    label: "Grand openings",
    icon: Store,
    eyebrow: "DOORS OPEN",
    title: "Grand Openings",
    subtitle: "A new chapter begins here.",
    note: "Be among the first to step inside.",
  },
  {
    id: "special",
    label: "Something special",
    icon: Sparkles,
    eyebrow: "A PERSONAL NOTE",
    title: "Something Special",
    subtitle: "Crafted for your own moment.",
    note: "Every occasion deserves its own tone.",
  },
] as const;

const CARD_BACKGROUNDS = ["bg-[#E3E1D8]", "bg-[#E5DFD7]", "bg-[#DCE2D7]"];

function Landing() {
  const navigate = useNavigate();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [selectedOccasionId, setSelectedOccasionId] = useState<string>(OCCASIONS[0].id);
  const [heroHovered, setHeroHovered] = useState(false);
  const [sampling, setSampling] = useState<GlyphSamplingResult | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [showDebug, setShowDebug] = useState(true);
  const [debugLayers, setDebugLayers] = useState<DebugLayers>({
    mask: true,
    contours: true,
    anchors: true,
    normals: true,
    tangents: true,
  });
  const headlineRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const updatePoints = () => {
      const el = headlineRef.current;
      if (!el) return;
      setSampling(sampleGlyphContours(el));
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(updatePoints);
    } else {
      updatePoints();
    }
    window.addEventListener("resize", updatePoints);
    return () => window.removeEventListener("resize", updatePoints);
  }, []);

  const selectedIndex = OCCASIONS.findIndex((o) => o.id === selectedOccasionId);
  const selectedOccasion = OCCASIONS[selectedIndex] ?? OCCASIONS[0];

  const handleCustomize = async (templateId: string) => {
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
    <div className="min-h-screen bg-[#FAF8F3] text-[#1A1C19]">
      {/* Centered Minimal Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-20 pb-24 text-center flex flex-col items-center">
        <div
          className="relative inline-block"
          onMouseEnter={() => setHeroHovered(true)}
          onMouseLeave={() => {
            setHeroHovered(false);
            setCursorPos(null);
          }}
          onPointerMove={(e) => {
            const rect = headlineRef.current?.getBoundingClientRect();
            if (!rect) return;
            setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          }}
        >
          {!(import.meta.env.DEV && showDebug) && (
            <ThreeFlowers
              points={sampling?.points ?? []}
              hovered={heroHovered}
              width={sampling?.width ?? 0}
              height={sampling?.height ?? 0}
            />
          )}
          {import.meta.env.DEV && showDebug && (
            <SamplingDebugOverlay
              sampling={sampling}
              cursor={cursorPos}
              layers={debugLayers}
            />
          )}

          <h1
            ref={headlineRef}
            className="relative z-10 font-display text-5xl sm:text-6xl lg:text-[4.5rem] leading-[1.03] tracking-tight text-[#1A1C19]"
          >
            Forever Begins with an{" "}
            <span className="italic text-[#5A6B58]">Invitation</span>
          </h1>
        </div>

        {import.meta.env.DEV && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setShowDebug((v) => !v)}
              className="px-2.5 py-1 rounded-full border border-[#D8D3C8] bg-[#F3F3EC] text-[#1A1C19] hover:border-[#2C3E2D] cursor-pointer"
            >
              {showDebug ? "Hide Sampling Debug" : "Show Sampling Debug"}
            </button>
            {showDebug &&
              (["mask", "contours", "anchors", "normals", "tangents"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setDebugLayers((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`px-2.5 py-1 rounded-full border capitalize transition-colors cursor-pointer ${
                    debugLayers[key]
                      ? "bg-[#2C3E2D] text-[#FAF8F3] border-[#2C3E2D]"
                      : "bg-[#FAF8F3] text-[#6B7066] border-[#DFDDD2]"
                  }`}
                >
                  {key}
                </button>
              ))}
          </div>
        )}

        <p className="mt-5 text-sm sm:text-base leading-relaxed text-[#575C53] max-w-2xl">
          Your personalised wedding website, just 2 minutes away
        </p>

        <div className="mt-9 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() =>
              document.getElementById("invitation-edit")?.scrollIntoView({ behavior: "smooth" })
            }
            aria-label="Scroll to templates"
            className="h-14 w-14 rounded-full bg-[#2C3E2D] text-[#FAF8F3] shadow-lg flex items-center justify-center hover:bg-[#213022] hover:scale-105 transition-all cursor-pointer"
          >
            <ArrowDown className="h-5 w-5" />
          </button>
        </div>

        {/* Centered iPhone Mockup below text */}
        {TEMPLATES[0] && (
          <Link
            to="/templates/$templateId"
            params={{ templateId: TEMPLATES[0].id }}
            className="mt-14 relative w-64 sm:w-72 aspect-[9/19] rounded-[2.75rem] border-[8px] border-[#1A1C19] bg-[#1A1C19] shadow-2xl overflow-hidden hover:scale-[1.02] transition-transform"
          >
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 h-5 w-20 rounded-full bg-[#1A1C19]" />
            <img
              src={TEMPLATES[0].thumbnail}
              alt={TEMPLATES[0].name}
              className="h-full w-full object-cover"
            />
          </Link>
        )}
      </section>

      {/* The Invitation Edit */}
      <section id="invitation-edit" className="max-w-6xl mx-auto px-6 pb-20">
        <div className="mb-8">
          <h2 className="font-display text-3xl sm:text-4xl text-[#1A1C19]">
            Signature Templates
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {TEMPLATES.map((t, idx) => {
            const bgClass = CARD_BACKGROUNDS[idx % CARD_BACKGROUNDS.length];
            const num = String(idx + 1).padStart(2, "0");
            const tiltClass = idx % 2 === 0 ? "-rotate-2" : "rotate-2";

            return (
              <article key={t.id} className="group flex flex-col">
                <div
                  className={`relative aspect-[4/5] rounded-sm overflow-hidden ${bgClass} p-6 flex items-center justify-center transition-colors`}
                >
                  <div className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full border border-white/40" />

                  <Link
                    to="/templates/$templateId"
                    params={{ templateId: t.id }}
                    className={`relative z-10 mx-auto w-[66%] aspect-[9/16] rounded-[1.6rem] border-[5px] border-white bg-white shadow-xl overflow-hidden transition-transform duration-500 ${tiltClass} group-hover:rotate-0 group-hover:scale-[1.03]`}
                  >
                    <img
                      src={t.thumbnail}
                      alt={t.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </Link>
                </div>

                <div className="pt-4 pb-2 flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl text-[#1A1C19]">{t.name}</h2>
                  <Link
                    to="/templates/$templateId"
                    params={{ templateId: t.id }}
                    aria-label={`Preview ${t.name}`}
                    className="h-9 w-9 shrink-0 rounded-full border border-[#D8D3C8] flex items-center justify-center text-[#1A1C19] hover:bg-[#2C3E2D] hover:text-white hover:border-[#2C3E2D] transition-colors"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="mt-2 pt-3 border-t border-[#E8E4DA]">
                  <button
                    type="button"
                    onClick={() => handleCustomize(t.id)}
                    disabled={loadingId === t.id}
                    className="inline-flex items-center gap-2 text-xs font-medium text-[#2C3E2D] hover:text-[#1A1C19] disabled:opacity-50 cursor-pointer"
                  >
                    {loadingId === t.id ? "Creating invite…" : "Customize this template"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Occasion Selector & Bespoke Collection (hidden for now) */}
      {false && (
        <>
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="rounded-sm border border-[#E8E4DA] bg-[#F3F3EC] p-6 sm:p-10 lg:p-12">
          <div className="border-b border-[#E0DFD5] pb-4 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#6B7066]">
              An Invitation For Every Chapter
            </p>
            <p className="font-display italic text-xs text-[#6B7066]">
              Made for your kind of celebration.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <p className="font-display italic text-base text-[#788672] mb-2">
                Life gives you the moment.
              </p>
              <h2 className="font-display text-4xl sm:text-5xl text-[#2C3E2D] leading-[1.04]">
                Let&apos;s make it
                <br />
                an occasion.
              </h2>
              <p className="mt-4 text-sm text-[#575C53] max-w-md leading-relaxed">
                A promise, a milestone, a room full of your favourite people. Set the tone with an
                invitation that feels as special as the day.
              </p>

              <p className="mt-8 mb-3 text-[10px] uppercase tracking-[0.22em] text-[#6B7066]">
                What are you celebrating?
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {OCCASIONS.map((occ, i) => {
                  const Icon = occ.icon;
                  const active = occ.id === selectedOccasion.id;
                  const isLast = i === OCCASIONS.length - 1;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => setSelectedOccasionId(occ.id)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-sm border text-left text-xs transition-all cursor-pointer ${
                        isLast ? "col-span-2" : ""
                      } ${
                        active
                          ? "bg-[#2C3E2D] text-[#FAF8F3] border-[#2C3E2D]"
                          : "bg-[#FAF8F3]/70 text-[#2E332C] border-[#DFDDD2] hover:border-[#2C3E2D]/40"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{occ.label}</span>
                      </span>
                      {active && <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 relative flex flex-col items-center">
              <div className="relative w-full max-w-md">
                <div className="aspect-[4/4.3] rounded-t-full overflow-hidden border-[6px] border-white shadow-md bg-[#E3E1D8]">
                  <img
                    src={heroImg}
                    alt={selectedOccasion.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="relative -mt-28 -ml-2 sm:-ml-6 w-[78%] bg-[#FAF8F3] border border-[#E5E0D4] shadow-xl p-6 sm:p-8 -rotate-3 transition-all">
                  <div className="border border-[#ECE8DD] p-4 sm:p-5 text-center">
                    <p className="text-[9px] uppercase tracking-[0.26em] text-[#788672]">
                      {selectedOccasion.eyebrow}
                    </p>
                    <Heart className="h-3.5 w-3.5 mx-auto my-2.5 text-[#788672]" />
                    <h3 className="font-display text-2xl sm:text-3xl text-[#2C3E2D]">
                      {selectedOccasion.title}
                    </h3>
                    <p className="font-display italic text-xs text-[#6B7066] mt-1.5">
                      {selectedOccasion.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 w-full max-w-md flex items-center justify-between text-[11px] text-[#6B7066]">
                <span>
                  {String(selectedIndex + 1).padStart(2, "0")} —{" "}
                  {String(OCCASIONS.length).padStart(2, "0")}
                </span>
                <p className="font-display italic text-sm text-[#4F544B] -rotate-2">
                  {selectedOccasion.note}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Bespoke Collection Split Section */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid lg:grid-cols-12 rounded-sm overflow-hidden border border-[#E8E4DA]">
          <div className="lg:col-span-6 bg-[#E7ECE2] p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#6B7066] text-center">
              The Bespoke Collection
            </p>

            <div className="my-12 flex items-center justify-center">
              <div className="relative h-72 sm:h-80 w-full max-w-sm flex items-center justify-center">
                {TEMPLATES.slice(0, 3).map((t, i) => {
                  const pos =
                    i === 0
                      ? "-translate-x-16 -rotate-6 z-10 scale-90"
                      : i === 1
                        ? "z-20 scale-100"
                        : "translate-x-16 rotate-6 z-30 scale-95";
                  return (
                    <div
                      key={t.id}
                      className={`absolute w-40 sm:w-44 aspect-[9/16] rounded-[1.4rem] border-4 border-white bg-white shadow-xl overflow-hidden ${pos}`}
                    >
                      <img
                        src={t.thumbnail}
                        alt={t.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="font-display italic text-xs text-[#4F544B] text-center">
              Real celebrations. Beautifully reimagined.
            </p>
          </div>

          <div className="lg:col-span-6 bg-[#F3F3EC] p-8 sm:p-12 flex flex-col justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#6B7066] mb-4">
                Considered. Crafted. Personal.
              </p>
              <h2 className="font-display text-3xl sm:text-5xl text-[#2C3E2D] leading-[1.06]">
                An occasion like yours.
                <br />
                An invitation
                <br />
                <span className="text-[#788672]">like no other.</span>
              </h2>
              <p className="mt-4 text-sm text-[#575C53] leading-relaxed">
                Created around your story, with the care your celebration deserves. From the first
                impression to the smallest detail, every element feels unmistakably yours.
              </p>

              <div className="mt-8 divide-y divide-[#DFDDD2] border-y border-[#DFDDD2]">
                {[
                  {
                    num: "01",
                    title: "A look that's yours",
                    desc: "Colours, typography and art direction inspired by your celebration.",
                  },
                  {
                    num: "02",
                    title: "A story worth sharing",
                    desc: "Your words, photographs and moments, woven into one experience.",
                  },
                  {
                    num: "03",
                    title: "Thoughtful in every detail",
                    desc: "Plan the guest experience with directions, event details and RSVP options.",
                  },
                ].map((item) => (
                  <div key={item.num} className="py-4 flex gap-5">
                    <span className="font-display italic text-sm text-[#788672] pt-0.5">
                      {item.num}
                    </span>
                    <div>
                      <h3 className="text-sm font-medium text-[#1A1C19]">{item.title}</h3>
                      <p className="text-xs text-[#6B7066] mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <Link
                to="/templates"
                className="w-full inline-flex items-center justify-between px-5 py-3.5 rounded-sm bg-[#2C3E2D] text-[#FAF8F3] text-xs font-medium tracking-wide hover:bg-[#213022] transition-colors"
              >
                <span>Explore all templates</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <p className="mt-2.5 text-[11px] text-[#6B7066]">
                Pick a template, customize it in minutes, and share your link.
              </p>
            </div>
          </div>
        </div>
      </section>
        </>
      )}

      <footer className="border-t border-[#E8E4DA] py-8 px-6 text-center text-xs text-[#6B7066]">
        Shaadi Invite — Custom Digital Wedding Invitations
      </footer>
    </div>
  );
}
