import { useEffect, useRef, type ReactNode } from "react";
import weddingFunctionsImg from "@/assets/screen-wedding-functions.png";
import photoMemoriesImg from "@/assets/screen-photo-memories.png";
import ourStoryImg from "@/assets/screen-our-story.png";
import venueImg from "@/assets/screen-venue.png";
import meetTheCoupleImg from "@/assets/screen-meet-the-couple.png";
import dressCodeImg from "@/assets/screen-dress-code.png";
import rsvpImg from "@/assets/screen-rsvp.png";
import theInvitationImg from "@/assets/screen-the-invitation.png";
import ourFamiliesImg from "@/assets/screen-our-families.png";
import heroInviteImg from "@/assets/screen-hero-invite.png";

interface IPhoneShowcaseProps {
  templateName: string;
}

const COLUMN_SPEEDS = [-110, -45, 55, -45, -110] as const;
const COLUMN_ENTRANCE_DELAY_MS = [480, 280, 120, 280, 480] as const;

function IPhoneFrame({
  innerRef,
  outerRef,
  entranceDelayMs,
  children,
}: {
  innerRef: (el: HTMLDivElement | null) => void;
  outerRef?: (el: HTMLDivElement | null) => void;
  entranceDelayMs: number;
  children: ReactNode;
}) {
  return (
    <div
      ref={outerRef}
      style={{ animationDelay: `${entranceDelayMs}ms` }}
      className="shrink-0 w-[68vw] max-w-[238px] snap-center lg:w-full lg:shrink animate-iphone-column-rise"
    >
      <div className="relative w-full aspect-[9/19] rounded-[2.25rem] border-[6px] border-[#1A1C19] bg-[#1A1C19] shadow-2xl overflow-hidden select-none">
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 h-3.5 w-14 rounded-full bg-[#1A1C19]" />
        <div ref={innerRef} className="h-full w-full will-change-transform">
          {children}
        </div>
      </div>
    </div>
  );
}

export function IPhoneShowcase({ templateName }: IPhoneShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroFrameRef = useRef<HTMLDivElement | null>(null);
  const columnRefs = useRef<Array<HTMLDivElement | null>>([]);
  const screenRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const container = containerRef.current;
    const heroFrame = heroFrameRef.current;
    if (container && heroFrame && window.innerWidth < 1024) {
      container.scrollLeft =
        heroFrame.offsetLeft - (container.clientWidth - heroFrame.clientWidth) / 2;
    }

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;
      const centerOffset = rect.top + rect.height * 0.35 - viewportHeight * 0.5;
      const progress = Math.max(-1.2, Math.min(1.2, -centerOffset / viewportHeight));
      const isDesktop = window.innerWidth >= 1024;

      columnRefs.current.forEach((colEl, idx) => {
        if (!colEl) return;
        const offset = isDesktop ? progress * COLUMN_SPEEDS[idx] : 0;
        colEl.style.transform = offset === 0 ? "" : `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      });

      screenRefs.current.forEach((screenEl, idx) => {
        if (!screenEl) return;
        const direction = idx % 2 === 0 ? 1 : -1;
        const innerOffset = progress * 22 * direction;
        screenEl.style.transform = `translate3d(0, ${innerOffset.toFixed(2)}px, 0) scale(1.1)`;
      });
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  const setColRef = (idx: number) => (el: HTMLDivElement | null) => {
    columnRefs.current[idx] = el;
  };
  const setScreenRef = (idx: number) => (el: HTMLDivElement | null) => {
    screenRefs.current[idx] = el;
  };

  return (
    <div
      ref={containerRef}
      className="mt-8 lg:-mt-8 w-full min-w-0 max-w-full px-5 pt-2 pb-10 lg:px-6 lg:pt-0 lg:pb-0 flex flex-nowrap overflow-x-auto overflow-y-hidden snap-x snap-mandatory gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible items-start"
    >
      {/* Column 1 (Outer Left) */}
      <div
        ref={setColRef(0)}
        className="contents lg:flex lg:flex-col lg:gap-5 lg:-mt-10 lg:will-change-transform"
      >
        <IPhoneFrame innerRef={setScreenRef(0)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[0]}>
          <img
            src={ourStoryImg}
            alt="Our Story"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>

        <IPhoneFrame innerRef={setScreenRef(1)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[0]}>
          <img
            src={weddingFunctionsImg}
            alt="Wedding Functions"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>
      </div>

      {/* Column 2 (Inner Left - staggered down) */}
      <div
        ref={setColRef(1)}
        className="contents lg:flex lg:flex-col lg:gap-5 lg:mt-8 lg:will-change-transform"
      >
        <IPhoneFrame innerRef={setScreenRef(2)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[1]}>
          <img
            src={meetTheCoupleImg}
            alt="Meet the Couple"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>

        <IPhoneFrame innerRef={setScreenRef(3)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[1]}>
          <img
            src={photoMemoriesImg}
            alt="Photo Memories"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>
      </div>

      {/* Column 3 (Center - staggered further down like reference) */}
      <div
        ref={setColRef(2)}
        className="contents lg:flex lg:flex-col lg:gap-5 lg:mt-32 lg:will-change-transform"
      >
        <IPhoneFrame
          outerRef={(el) => {
            heroFrameRef.current = el;
          }}
          innerRef={setScreenRef(4)}
          entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[2]}
        >
          <img
            src={heroInviteImg}
            alt={templateName}
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>

        <IPhoneFrame innerRef={setScreenRef(5)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[2]}>
          <img src={rsvpImg} alt="RSVP" className="h-full w-full object-cover bg-[#FDF6F0]" />
        </IPhoneFrame>
      </div>

      {/* Column 4 (Inner Right - staggered down) */}
      <div
        ref={setColRef(3)}
        className="contents lg:flex lg:flex-col lg:gap-5 lg:mt-8 lg:will-change-transform"
      >
        <IPhoneFrame innerRef={setScreenRef(6)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[3]}>
          <img
            src={theInvitationImg}
            alt="The Invitation"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>

        <IPhoneFrame innerRef={setScreenRef(7)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[3]}>
          <img
            src={dressCodeImg}
            alt="Dress Code"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>
      </div>

      {/* Column 5 (Outer Right) */}
      <div
        ref={setColRef(4)}
        className="contents lg:flex lg:flex-col lg:gap-5 lg:-mt-10 lg:will-change-transform"
      >
        <IPhoneFrame innerRef={setScreenRef(8)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[4]}>
          <img
            src={ourFamiliesImg}
            alt="Our Families"
            className="h-full w-full object-cover bg-[#FDF6F0]"
          />
        </IPhoneFrame>

        <IPhoneFrame innerRef={setScreenRef(9)} entranceDelayMs={COLUMN_ENTRANCE_DELAY_MS[4]}>
          <img src={venueImg} alt="Venue" className="h-full w-full object-cover bg-[#FDF6F0]" />
        </IPhoneFrame>
      </div>
    </div>
  );
}
