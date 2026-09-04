import { useState, useEffect, useRef } from "react";
import {
  Heart,
  MapPin,
  Calendar,
  Clock,
  Volume2,
  VolumeX,
  Share2,
  Sparkles,
  Flower2,
  Music,
  Send,
  X,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  CheckCircle2,
} from "lucide-react";
import type { InviteData } from "@/lib/invite-types";
import heroFallback from "@/assets/wedding-hero.jpg";
import { toast } from "sonner";

interface Props {
  data: InviteData;
}

function formatDate(iso: string) {
  if (!iso) return "TBA";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function useCountdown(iso?: string) {
  const [timeLeft, setTimeLeft] = useState(() => {
    if (!iso) return null;
    const target = new Date(iso).getTime();
    if (isNaN(target)) return null;
    const diff = Math.max(0, target - Date.now());
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    };
  });

  useEffect(() => {
    if (!iso) return;
    const timer = setInterval(() => {
      const target = new Date(iso).getTime();
      if (isNaN(target)) return;
      const diff = Math.max(0, target - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [iso]);

  return timeLeft;
}

export function RoyalCinematicTemplate({ data }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number | null>(null);
  
  // RSVP Form State
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttending, setRsvpAttending] = useState<"yes" | "no">("yes");
  const [rsvpGuests, setRsvpGuests] = useState("1");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [wishes, setWishes] = useState<
    Array<{ name: string; message: string; date: string }>
  >([
    {
      name: "Aarti & Rajesh Shah",
      message: "Wishing you both a lifetime of happiness, love, and laughter! Can't wait to celebrate!",
      date: "Just now",
    },
    {
      name: "Vikram & Pooja Malhotra",
      message: "Congratulations Nitin and Rita! May your love story continue to blossom forever.",
      date: "2 hours ago",
    },
  ]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const countdown = useCountdown(data.weddingDate || "2026-11-25T18:00:00");
  const hero = data.heroPhoto || heroFallback;

  // Audio Play / Pause handler
  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => toast.error("Click anywhere to enable background music"));
    }
  };

  const handleOpenGate = () => {
    setIsOpen(true);
    if (audioRef.current) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleRSVPSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (rsvpMessage.trim()) {
      setWishes((prev) => [
        { name: rsvpName, message: rsvpMessage, date: "Just now" },
        ...prev,
      ]);
    }
    toast.success("Thank you for your RSVP & blessings!");
    setRsvpName("");
    setRsvpMessage("");
  };

  const shareOnWhatsApp = () => {
    const text = `You're cordially invited to the wedding celebration of ${data.brideName} & ${data.groomName}! ✨ Check out our website: ${window.location.href}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="relative min-h-screen w-full bg-[#faf5f0] flex justify-center selection:bg-[#c9953a] selection:text-[#1c0d05]">
      {/* Background Audio */}
      <audio
        ref={audioRef}
        loop
        src="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=indian-wedding-flute-royalty-free-111457.mp3"
      />

      {/* Floating Music Button (Visible when open) */}
      {isOpen && (
        <button
          onClick={toggleAudio}
          className="fixed top-4 right-4 z-[90] h-11 w-11 rounded-full bg-[#7a1f3d] text-[#f5d6a0] border-2 border-[#c9953a] shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
          title={isPlaying ? "Mute Music" : "Play Music"}
        >
          {isPlaying ? (
            <div className="flex items-center gap-0.5">
              <span className="w-1 h-4 bg-[#f5d6a0] animate-bounce" />
              <span className="w-1 h-5 bg-[#c9953a] animate-bounce [animation-delay:0.2s]" />
              <span className="w-1 h-3 bg-[#f5d6a0] animate-bounce [animation-delay:0.4s]" />
            </div>
          ) : (
            <VolumeX className="h-5 w-5" />
          )}
        </button>
      )}

      {/* Entrance Gate Overlay */}
      {!isOpen && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-6 text-center bg-[#1c0d05] text-[#f5d6a0] select-none">
          <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-[#c9953a]/30 animate-ping" />
            <div className="absolute inset-0 rounded-full border-2 border-[#c9953a] border-t-transparent animate-spin" />
            <div className="h-20 w-20 rounded-full bg-[#7a1f3d] border-2 border-[#c9953a] flex items-center justify-center shadow-[0_0_30px_rgba(201,149,58,0.5)]">
              <Heart className="h-10 w-10 text-[#c9953a] fill-[#c9953a] animate-pulse" />
            </div>
          </div>
          
          <p className="text-xs uppercase tracking-[0.4em] text-[#c9953a] font-medium mb-3">
            || श्री गणेशाय नमः ||
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#f5d6a0] mb-3">
            {data.brideName} & {data.groomName}
          </h1>
          <p className="text-sm italic text-[#f5d6a0]/80 max-w-xs mb-8">
            Are getting married! You are cordially invited to celebrate our grand shaadi.
          </p>

          <button
            onClick={handleOpenGate}
            className="group relative px-8 py-4 rounded-full bg-gradient-to-r from-[#7a1f3d] via-[#a32a51] to-[#7a1f3d] text-[#f5d6a0] font-display text-lg tracking-wider border-2 border-[#c9953a] shadow-[0_10px_30px_rgba(122,31,61,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
          >
            <Sparkles className="h-5 w-5 text-[#c9953a] animate-spin" />
            Tap to Open Invitation
            <Sparkles className="h-5 w-5 text-[#c9953a] animate-spin" />
          </button>
        </div>
      )}

      {/* Main Invitation Web App Layout (Max 430px Mobile Centered) */}
      <main className="relative w-full max-w-[430px] min-h-screen bg-[#fdfaf5] text-[#4a3424] shadow-[0_0_50px_rgba(139,115,85,0.15)] sm:border-x sm:border-[#c9953a]/30 overflow-x-hidden z-10 flex flex-col pb-24">
        
        {/* Header Invocation */}
        <div className="pt-10 pb-4 text-center px-4 bg-gradient-to-b from-[#1c0d05] to-[#fdfaf5]">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#7a1f3d]/90 border border-[#c9953a]/60 text-[#f5d6a0] text-xs uppercase tracking-[0.3em] font-medium shadow-md">
            <Flower2 className="h-3.5 w-3.5 text-[#c9953a]" />
            || श्री गणेशाय नमः ||
            <Flower2 className="h-3.5 w-3.5 text-[#c9953a]" />
          </div>
        </div>

        {/* Hero Section */}
        <section className="relative px-6 text-center py-6">
          <div className="relative mx-auto w-full max-w-[340px] aspect-[3/4] rounded-[2rem] overflow-hidden border-4 border-[#c9953a]/80 p-2 bg-[#1c0d05] shadow-2xl">
            <div className="relative w-full h-full rounded-[1.5rem] overflow-hidden">
              <img
                src={hero}
                alt={`${data.brideName} & ${data.groomName}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1c0d05]/90 via-transparent to-black/20" />
              
              <div className="absolute bottom-6 inset-x-4 text-[#f5d6a0]">
                <p className="text-xs uppercase tracking-[0.3em] font-semibold text-[#c9953a] mb-1">
                  We are getting married
                </p>
                <h1 className="font-display text-4xl sm:text-5xl leading-tight drop-shadow-md">
                  {data.brideName}
                  <span className="block text-2xl text-[#c9953a] my-0.5 font-serif italic">&amp;</span>
                  {data.groomName}
                </h1>
              </div>
            </div>
          </div>

          <p className="mt-6 text-sm italic text-[#6b4f2c] max-w-xs mx-auto leading-relaxed">
            "{data.tagline}"
          </p>

          {data.weddingDate && (
            <div className="mt-4 inline-block px-5 py-2 rounded-full bg-[#7a1f3d]/10 border border-[#7a1f3d]/30 text-[#7a1f3d] font-display text-lg font-semibold tracking-wide">
              {formatDate(data.weddingDate)}
            </div>
          )}
        </section>

        {/* Live Countdown Section */}
        {countdown && (
          <section className="py-8 px-6 my-4 bg-gradient-to-r from-[#7a1f3d] via-[#5c162e] to-[#7a1f3d] text-[#f5d6a0] text-center shadow-lg border-y-2 border-[#c9953a]">
            <p className="text-xs uppercase tracking-[0.35em] text-[#c9953a] font-semibold mb-4 flex items-center justify-center gap-2">
              <Clock className="h-4 w-4" /> Counting Down to Big Day
            </p>
            <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
              {[
                { label: "Days", val: countdown.days },
                { label: "Hours", val: countdown.hours },
                { label: "Mins", val: countdown.minutes },
                { label: "Secs", val: countdown.seconds },
              ].map((c) => (
                <div
                  key={c.label}
                  className="bg-[#1c0d05]/70 border border-[#c9953a]/40 rounded-xl p-2 shadow-inner"
                >
                  <span className="font-display text-2xl sm:text-3xl text-[#f5d6a0] block leading-none font-bold">
                    {String(c.val).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#c9953a] block mt-1">
                    {c.label}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Multi-Event Itinerary Section */}
        <section className="py-8 px-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.3em] text-[#7a1f3d] font-bold mb-2">
              <Sparkles className="h-3.5 w-3.5 text-[#c9953a]" />
              Sacred Ceremonies
              <Sparkles className="h-3.5 w-3.5 text-[#c9953a]" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#7a1f3d]">
              Wedding Events Schedule
            </h2>
            <div className="w-16 h-0.5 bg-[#c9953a] mx-auto mt-3" />
          </div>

          <div className="space-y-6">
            {data.events.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground">
                No events added yet.
              </p>
            ) : (
              data.events.map((ev, i) => (
                <div
                  key={ev.id}
                  className="relative rounded-2xl bg-white border-2 border-[#c9953a]/30 p-5 shadow-md hover:shadow-xl transition-all overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#7a1f3d]/10 to-transparent rounded-bl-full pointer-events-none" />
                  
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-full bg-[#7a1f3d] text-[#f5d6a0] flex items-center justify-center font-display text-lg font-bold shadow-md border border-[#c9953a]">
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="font-display text-2xl text-[#7a1f3d] leading-none">
                        {ev.kind}
                      </h3>
                      <p className="text-xs text-[#c9953a] font-semibold mt-1 flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {formatDate(ev.date)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-[#4a3424] mt-4 border-t border-[#c9953a]/20 pt-3">
                    {ev.time && (
                      <div className="flex items-center gap-2 text-xs font-medium text-[#7a1f3d]">
                        <Clock className="h-3.5 w-3.5 text-[#c9953a]" />
                        <span>{ev.time} onwards</span>
                      </div>
                    )}

                    {(ev.venue || ev.address) && (
                      <div className="flex items-start gap-2 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-[#c9953a] shrink-0 mt-0.5" />
                        <div>
                          <strong className="block text-[#7a1f3d]">
                            {ev.venue}
                          </strong>
                          {ev.address && (
                            <span className="text-muted-foreground block">
                              {ev.address}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {ev.note && (
                      <p className="text-xs italic text-[#7a1f3d]/80 pt-1">
                        ✨ {ev.note}
                      </p>
                    )}

                    {ev.mapUrl && (
                      <a
                        href={ev.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7a1f3d] text-[#f5d6a0] text-xs font-bold shadow-sm hover:bg-[#60172f] transition-colors"
                      >
                        <MapPin className="h-3.5 w-3.5" /> Get Directions
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Photo Gallery Grid & Lightbox */}
        {data.gallery.length > 0 && (
          <section className="py-8 px-6 bg-[#faf3ea]">
            <div className="text-center mb-8">
              <p className="text-xs uppercase tracking-[0.3em] text-[#c9953a] font-bold mb-1">
                Pre-Wedding Memories
              </p>
              <h2 className="font-display text-3xl text-[#7a1f3d]">
                Photo Gallery
              </h2>
              <div className="w-16 h-0.5 bg-[#c9953a] mx-auto mt-2" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {data.gallery.map((photo, idx) => (
                <button
                  key={photo.id}
                  onClick={() => setActivePhotoIdx(idx)}
                  className="group relative aspect-square rounded-xl overflow-hidden border-2 border-[#c9953a]/30 shadow-sm focus:outline-none"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || "Gallery"}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Sparkles className="h-6 w-6 text-[#f5d6a0]" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Lightbox Modal */}
        {activePhotoIdx !== null && data.gallery[activePhotoIdx] && (
          <div className="fixed inset-0 z-[300] bg-black/90 flex flex-col items-center justify-center p-4">
            <button
              onClick={() => setActivePhotoIdx(null)}
              className="absolute top-4 right-4 text-white p-2 rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-6 w-6" />
            </button>
            
            <img
              src={data.gallery[activePhotoIdx].url}
              alt="Full size"
              className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg border-2 border-[#c9953a]"
            />

            {data.gallery[activePhotoIdx].caption && (
              <p className="text-white text-center mt-3 text-sm italic font-display">
                {data.gallery[activePhotoIdx].caption}
              </p>
            )}

            <div className="flex items-center gap-4 mt-4">
              <button
                onClick={() =>
                  setActivePhotoIdx((prev) =>
                    prev !== null
                      ? (prev - 1 + data.gallery.length) % data.gallery.length
                      : 0
                  )
                }
                className="text-[#f5d6a0] p-2 bg-[#7a1f3d] rounded-full"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <span className="text-white text-xs">
                {activePhotoIdx + 1} / {data.gallery.length}
              </span>
              <button
                onClick={() =>
                  setActivePhotoIdx((prev) =>
                    prev !== null ? (prev + 1) % data.gallery.length : 0
                  )
                }
                className="text-[#f5d6a0] p-2 bg-[#7a1f3d] rounded-full"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>
          </div>
        )}

        {/* RSVP & Wishes Section */}
        <section className="py-8 px-6">
          <div className="rounded-2xl bg-white border-2 border-[#c9953a]/40 p-6 shadow-xl">
            <div className="text-center mb-6">
              <UserCheck className="h-8 w-8 text-[#7a1f3d] mx-auto mb-2" />
              <h2 className="font-display text-3xl text-[#7a1f3d]">
                Confirm Your Presence
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Please let us know if you can make it to our special day
              </p>
            </div>

            <form onSubmit={handleRSVPSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#7a1f3d] font-bold mb-1">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Drashti Shah"
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#c9953a]/40 focus:outline-none focus:border-[#7a1f3d] bg-[#fdfaf5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#7a1f3d] font-bold mb-1">
                    Will you attend?
                  </label>
                  <select
                    value={rsvpAttending}
                    onChange={(e) =>
                      setRsvpAttending(e.target.value as "yes" | "no")
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-[#c9953a]/40 bg-[#fdfaf5]"
                  >
                    <option value="yes">Joyfully Accept</option>
                    <option value="no">Regretfully Decline</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#7a1f3d] font-bold mb-1">
                    Number of Guests
                  </label>
                  <select
                    value={rsvpGuests}
                    onChange={(e) => setRsvpGuests(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#c9953a]/40 bg-[#fdfaf5]"
                  >
                    <option value="1">1 Person</option>
                    <option value="2">2 Persons</option>
                    <option value="3">3+ Family</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#7a1f3d] font-bold mb-1">
                  Leave a Wish / Blessing
                </label>
                <textarea
                  rows={2}
                  placeholder="Share your warm wishes for Nitin & Rita..."
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#c9953a]/40 focus:outline-none focus:border-[#7a1f3d] bg-[#fdfaf5]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#7a1f3d] hover:bg-[#60172f] text-[#f5d6a0] font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Send className="h-4 w-4" /> Send RSVP & Blessings
              </button>
            </form>

            {/* Wishes Feed */}
            {wishes.length > 0 && (
              <div className="mt-8 border-t border-[#c9953a]/20 pt-4">
                <h3 className="font-display text-lg text-[#7a1f3d] mb-3 flex items-center gap-1.5">
                  <Heart className="h-4 w-4 text-[#c9953a] fill-[#c9953a]" /> Warm Wishes
                </h3>
                <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                  {wishes.map((w, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#fdfaf5] border border-[#c9953a]/20 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[#7a1f3d]">
                        <span>{w.name}</span>
                        <span className="text-[10px] text-muted-foreground font-normal">
                          {w.date}
                        </span>
                      </div>
                      <p className="text-muted-foreground mt-1 italic">
                        "{w.message}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center py-10 px-6 bg-[#1c0d05] text-[#f5d6a0] border-t-2 border-[#c9953a]">
          <Heart className="h-6 w-6 text-[#c9953a] fill-[#c9953a] mx-auto mb-2 animate-pulse" />
          <h2 className="font-display text-3xl">
            {data.brideName} & {data.groomName}
          </h2>
          <p className="text-xs text-[#c9953a] mt-1 italic">
            Thank you for being part of our journey
          </p>
          <p className="text-[10px] text-muted-foreground mt-6">
            Crafted with ♥ on Shaadi Invite
          </p>
        </footer>

      </main>
    </div>
  );
}
