import React, { useEffect, useRef, useState } from "react";
import { Megaphone, Pause, Play } from "lucide-react";
import "./AnnouncementBar.css";

import { announcementDuration, normalizeAnnouncementSpeed } from "./announcementSpeed";

export default function AnnouncementBar({ enabled = false, text = "", speed = 48 }) {
  const scrollSpeed = normalizeAnnouncementSpeed(speed);
  const message = typeof text === "string" ? text.trim().replace(/\s+/g, " ") : "";
  const visible = enabled === true && Boolean(message);
  const viewportRef = useRef(null);
  const measureRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [track, setTrack] = useState({ count: 2, distance: 1200 });

  useEffect(() => {
    if (!visible) return;
    const viewport = viewportRef.current;
    const measure = measureRef.current;
    if (!viewport || !measure) return;

    const calculate = () => {
      const viewWidth = viewport.clientWidth;
      const textWidth = measure.getBoundingClientRect().width;
      if (!viewWidth || !textWidth) return;
      const step = textWidth + 44;
      const count = Math.max(2, Math.ceil(viewWidth / step) + 1);
      const distance = count * step;
      setTrack((previous) =>
        previous.count === count && Math.abs(previous.distance - distance) < 0.05
          ? previous
          : { count, distance }
      );
    };

    calculate();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(calculate) : null;
    observer?.observe(viewport);
    observer?.observe(measure);
    window.addEventListener("resize", calculate);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", calculate);
    };
  }, [visible, message]);

  if (!visible) return null;

  return (
    <section
      className={`site-announcement ${paused ? "site-announcement--paused" : ""}`}
      aria-label="Website announcement"
    >
      <div className="site-announcement__inner">
        <span className="site-announcement__icon" aria-hidden="true">
          <Megaphone size={15} strokeWidth={2} />
        </span>

        <div className="site-announcement__viewport" ref={viewportRef}>
          {/* Screen readers hear the message once, not the visual repetitions. */}
          <span className="site-announcement__sr">{message}</span>
          <span ref={measureRef} className="site-announcement__measure" aria-hidden="true">
            {message}
          </span>
          <div
            key={message}
            className="site-announcement__track"
            style={{ "--announcement-duration": `${announcementDuration(track.distance, scrollSpeed)}s` }}
            aria-hidden="true"
          >
            {[0, 1].map((group) => (
              <div key={group} className="site-announcement__group">
                {Array.from({ length: track.count }, (_, i) => (
                  <span key={i} className="site-announcement__item">
                    <span className="site-announcement__dot" aria-hidden="true" />
                    <span dir="auto">{message}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
          <span className="site-announcement__static" dir="auto" aria-hidden="true">{message}</span>
        </div>

        <button
          type="button"
          className="site-announcement__control"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? "Resume announcement scrolling" : "Pause announcement scrolling"}
          title={paused ? "Resume scrolling" : "Pause scrolling"}
        >
          {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}
