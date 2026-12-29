import { Envelope } from "./Envelope";
import { useEnvelope, ease } from "./useEnvelope";
import { useInvitationMusic } from "../../useInvitationMusic";
import { graceDemo } from "./demo";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, DoorOpen, Flower2, Sparkles, Utensils, Music } from "lucide-react";
import type { InviteData } from "@/lib/invite-types";
import { DateCard } from "./DateCard";
import "./grace.css";

const program = [
  ["6:00 pm", "Baraat & Guest Welcome"],
  ["6:30 pm", "Varmala & Bride Entrance"],
  ["7:30 pm", "Sacred Pheras"],
  ["8:30 pm", "Dinner"],
  ["10:00 pm", "Sangeet & Celebrations"],
];
const icons = [DoorOpen, Flower2, Sparkles, Utensils, Music];
function Countdown({ target }: { target: number }) {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = Math.max(0, Math.floor((target - (now ?? target)) / 1000));
  return (
    <div className="tg-clock">
      {[t / 86400, (t / 3600) % 24, (t / 60) % 60, t % 60].map((v, i) => (
        <div key={i}>
          {now ? String(Math.floor(v)).padStart(2, "0") : "–"}
          <small>{["Days", "Hours", "Minutes", "Seconds"][i]}</small>
        </div>
      ))}
    </div>
  );
}
function Corners() {
  return (
    <>
      <i className="tg-art tg-left" />
      <i className="tg-art tg-right" />
    </>
  );
}
export function TimelessGrace({ data }: { data: InviteData }) {
  const { startMusic, player } = useInvitationMusic("tg-music");
  const page = useRef<HTMLDivElement>(null);
  const dateSection = useRef<HTMLElement>(null);
  const demo = data === graceDemo;
  const { groomName: g, brideName: b, events } = data;
  const wedding = events.find((e) => e.kind === "Wedding") ?? events[0];
  const day = data.weddingDate || wedding?.date;
  const date = new Date(day + "T12:00:00Z");
  const target = Date.parse(day + "T" + (wedding?.time || "00:00") + (demo ? "+05:30" : ""));
  const location = [wedding?.venue, wedding?.address].filter(Boolean).join(", ");
  const maps = "https://maps.google.com/maps?q=" + encodeURIComponent(location);
  const timeline = demo
    ? program
    : events.map((e) => [[e.date, e.time].filter(Boolean).join(" · "), e.note || e.kind]);
  const { open, time, start, controls } = useEnvelope(startMusic);
  const phase = open ? "open" : time ? "opening" : "closed";
  useEffect(() => {
    if (!open || !page.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("tg-visible");
          observer.unobserve(e.target);
        }
      }),
    );
    page.current.querySelectorAll(".tg-step,.tg-swatches").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [open, timeline.length]);
  return (
    <div ref={page} className={"tg tg-" + phase}>
      {player}
      {controls}
      <div className="tg-wrap">
        <div
          className="tg-stage"
          style={{ transform: "translateY(" + (1 - ease(time, 1.3, 3.2)) * 1.9 + "%)" }}
        >
          <div
            className="tg-scene"
            style={{
              opacity: ease(time, 1.14, 2.26),
              clipPath: "inset(" + 7.2 * (1 - ease(time, 1.85, 3.2)) + "% 0)",
              transform: "scale(" + (0.93 + 0.07 * ease(time, 1.14, 3.2)) + ")",
            }}
            aria-hidden={!open}
          >
            <img alt="" src="/grace/scene.jpg" />
            <div>
              Welcome to the<h2>Wedding Ceremony</h2>of
              <h1 style={{ fontSize: Math.min(11, 88 / Math.max(g.length, b.length, 1)) + "cqw" }}>
                {g}
                <em>&amp;</em>
                {b}
              </h1>
            </div>
            <button
              type="button"
              aria-label="Scroll down"
              disabled={!open}
              onClick={() =>
                (dateSection.current ?? page.current?.querySelector(".tg-invite"))?.scrollIntoView()
              }
            >
              <span className="sr-only">Scroll down</span>
              <ChevronDown aria-hidden="true" className="opacity-0" />
            </button>
          </div>
          {!open && <Envelope time={time} start={start} />}
        </div>
        {open && (
          <>
            {Number.isFinite(date.getTime()) && (
              <section ref={dateSection} className="tg-date">
                <h2>The Date</h2>✦ Scratch to reveal the date ✦
                <div>
                  {[
                    date.getUTCDate().toString(),
                    date.toLocaleString("en", { month: "long", timeZone: "UTC" }),
                    date.getUTCFullYear().toString(),
                  ].map((v, i) => (
                    <DateCard key={i} label={["Day", "Month", "Year"][i]} value={v} />
                  ))}
                </div>
              </section>
            )}
            <section className="tg-invite">
              <i className="tg-art tg-arch" />
              <div lang="hi">॥ श्री गणेशाय नमः ॥</div>
              <small>
                You are invited to the
                <br />
                Wedding ceremony of
              </small>
              <h3>{g}</h3>
              {demo && (
                <small>
                  Son of
                  <br />
                  Tejas Pravinchandra Patel
                  <br />
                  Reshma Tejas Patel
                </small>
              )}
              <h2>With</h2>
              <h3>{b}</h3>
              {demo && (
                <small>
                  Daughter of
                  <br />
                  Ashwin Keshavlal Patel
                  <br />
                  Asha Ashwin Patel
                </small>
              )}
              <h2>Dear Friends and Family</h2>
              {data.tagline}
              <Corners />
            </section>
            <section>
              <div className="tg-divider" />
              <p lang="hi">सखे सप्तपदा भव</p>
              “With seven sacred steps, we become lifelong companions.”
              <br />
              (Rigveda Vivah Sanskar)
            </section>
            {data.heroPhoto && (
              <img className="tg-photo" src={data.heroPhoto} alt={g + " and " + b} />
            )}
            {timeline.length > 0 && (
              <section>
                <h2>Wedding Timeline</h2>
                <div className="tg-divider" />
                <div className="tg-line">
                  {timeline.map(([time, title], i) => {
                    const Icon = icons[i % icons.length];
                    return (
                      <div key={i} className="tg-step">
                        <div>
                          <Icon strokeWidth={0.75} />
                        </div>
                        <div>
                          <h2>{time}</h2>
                          {title}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
            {Number.isFinite(target) && (
              <section>
                <h2>The Celebration Begins</h2>
                <div className="tg-divider" />
                <Countdown target={target} />
              </section>
            )}
            {location && (
              <section className="tg-location">
                <h2>Location</h2>
                <div className="tg-divider" />
                <p>{wedding.address}</p>
                {wedding.venue}
                {demo && <i className="tg-art tg-hotel" />}
                <iframe loading="lazy" title="Wedding venue" src={maps + "&output=embed"} />
                <a
                  href={/^https?:\/\//i.test(wedding.mapUrl || "") ? wedding.mapUrl : maps}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Maps ↗
                </a>
              </section>
            )}
            <section>
              <h2>Dress Code</h2>
              <div className="tg-divider" />
              <i className="tg-art tg-dress" />
              We kindly invite our guests to dress in<h2>Traditional Indian Attire</h2>in soft
              pastel shades.
              <div className="tg-divider" />
              Recommended shades
              <div className="tg-swatches">
                {["#d2c2df", "#f7cdb1", "#f8dfa3", "#eac3c0", "#c1cacc", "#c5b7a3"].map(
                  (color, i) => (
                    <i key={color} style={{ background: color, animationDelay: i * 100 + "ms" }} />
                  ),
                )}
              </div>
              <div className="tg-divider" />
              Please avoid wearing beige, as it has been reserved for the bride and groom.
              <br />
              <br />
              Sage green is reserved exclusively for the bridesmaids.
            </section>
            <section className="tg-gifts">
              <Corners />
              <h2>Gift Preferences</h2>
              <div className="tg-divider" />
              Your love, prayers, and presence mean the world to us.
              <div className="tg-divider" />
              While we adore your little ones, we have chosen to make this an adults-only
              celebration. We appreciate your understanding.
            </section>
            <section className="tg-rsvp">
              <h2>Confirm Your Attendance</h2>
              <div className="tg-divider" />
              To help us prepare for a joyful celebration, kindly confirm your attendance
              {demo ? " by 30 November 2026" : ""}.
              <label>
                Guest details
                <textarea placeholder="Your name and attendance details" rows={3} />
              </label>
              <button type="button" disabled>
                RSVP
              </button>
            </section>
            <footer>
              <Corners />
              <h2>Hope to see you there</h2>Designed with love
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
