export function getYouTubeId(raw) {
  try {
    const url = new URL(String(raw || "").trim());
    if (!["http:", "https:"].includes(url.protocol)) return "";
    const host = url.hostname.toLowerCase();
    const parts = url.pathname.split("/").filter(Boolean);
    let id = "";
    if (host === "youtu.be") id = parts[0];
    else if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
      id = parts[0] === "watch" ? url.searchParams.get("v") : ["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id || "") ? id : "";
  } catch { return ""; }
}

export function getHeroTVEmbed(raw) {
  const id = getYouTubeId(raw);
  return id ? `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&controls=1&rel=0` : "";
}

export function safeBannerLink(raw) {
  const value = String(raw || "").trim();
  if (!value || /[\\\x00-\x20\x7f]/.test(value)) return "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.hostname && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

export function selectHeroMedia(banners = [], videos = []) {
  return {
    slides: banners.filter((banner) => banner.position !== "side" && banner.imageUrl),
    side: banners.find((banner) => banner.position === "side" && banner.imageUrl) || null,
    tv: videos.find((video) => video.isActive === true && video.showOnHeroTV === true && getYouTubeId(video.youtubeUrl)) || null,
  };
}
