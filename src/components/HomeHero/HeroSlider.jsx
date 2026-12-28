import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Slider from "react-slick";
import { getHeroTVEmbed, safeBannerLink, selectHeroMedia } from "./heroMedia";

import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "./HeroSection.css";

const API_BASE = (import.meta.env.VITE_APP_SERVER_URL || "http://localhost:5000").replace(/\/+$/, "");

function normalizeApiArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
}

function resolveImageUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  return /^https?:\/\//i.test(value) ? value : `${API_BASE}/${value.replace(/^\/+/, "")}`;
}

async function getJson(path, signal) {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) throw new Error("Could not load hero media");
  return res.json();
}

function BannerLink({ to, children }) {
  if (!to) return children;
  if (to.startsWith("/")) return <Link className="hero-banner-link" to={to}>{children}</Link>;
  return <a className="hero-banner-link" href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function Arrow({ onClick, direction }) {
  return (
    <button type="button" className={`hero-arrow hero-arrow--${direction}`} onClick={onClick}
      aria-label={direction === "next" ? "Next banner" : "Previous banner"}>
      {direction === "next" ? "›" : "‹"}
    </button>
  );
}

export default function HeroSlider() {
  const bannersQuery = useQuery({
    queryKey: ["hero-banners"],
    queryFn: ({ signal }) => getJson("/api/banners", signal),
    staleTime: 30_000,
    retry: 1,
  });
  const videosQuery = useQuery({
    queryKey: ["hero-tv-videos"],
    queryFn: ({ signal }) => getJson("/api/videos", signal),
    staleTime: 30_000,
    retry: 1,
  });

  const { slides, side, tv } = selectHeroMedia(
    normalizeApiArray(bannersQuery.data),
    Array.isArray(videosQuery.data?.items) ? videosQuery.data.items : []
  );
  const hasSide = Boolean(side || tv);
  const hasMain = slides.length > 0;
  const settings = {
    dots: slides.length > 1,
    infinite: slides.length > 1,
    speed: 350,
    autoplay: slides.length > 1,
    autoplaySpeed: 2500,
    cssEase: "ease-out",
    lazyLoad: "ondemand",
    pauseOnHover: true,
    swipeToSlide: true,
    touchThreshold: 10,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: slides.length > 1,
    nextArrow: <Arrow direction="next" />,
    prevArrow: <Arrow direction="prev" />,
    responsive: [{ breakpoint: 640, settings: { arrows: false, dots: slides.length > 1 } }],
  };

  if (bannersQuery.isPending || (videosQuery.isPending && !hasSide)) {
    return <section className="hero-wrap"><div className="hero-skeleton animate-pulse" /></section>;
  }
  if (!hasMain && !hasSide) return null;

  return (
    <section className="hero-wrap" aria-label="Featured offers and videos">
      <div className={`hero-layout ${hasMain && hasSide ? "hero-layout--split" : ""}`}>
        {hasMain && (
          <div className="hero-main">
            <Slider {...settings}>
              {slides.map((banner, index) => (
                <div className="hero-slide" key={banner._id || banner.id || banner.imageUrl}>
                  <BannerLink to={safeBannerLink(banner.to)}>
                    <img src={resolveImageUrl(banner.imageUrl)} alt={banner.title || `Banner ${index + 1}`}
                      className="hero-main-image" loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"} decoding="async" />
                  </BannerLink>
                </div>
              ))}
            </Slider>
          </div>
        )}
        {hasSide && (
          <aside className={`hero-side ${side && tv ? "hero-side--two" : ""}`} aria-label="Promotions">
            {side && (
              <div className="hero-side-banner">
                <BannerLink to={safeBannerLink(side.to) || "/all-product"}>
                  <img src={resolveImageUrl(side.imageUrl)} alt={side.title || "Featured promotion"} decoding="async" />
                </BannerLink>
              </div>
            )}
            {tv && (
              <div className="hero-tv">
                <iframe key={tv._id || tv.youtubeUrl} src={getHeroTVEmbed(tv.youtubeUrl)}
                  title={tv.title || "Aasthabank promotional video"}
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              </div>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
