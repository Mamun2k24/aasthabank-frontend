import { useEffect } from "react";
import useGeneralSettings, { resolveLogoUrl } from "../../hooks/useGeneralSettings";

// Mount once inside QueryClientProvider, above all route layouts.
export default function DynamicFavicon() {
  const { data } = useGeneralSettings();
  const faviconUrl = resolveLogoUrl(data?.faviconUrl);

  useEffect(() => {
    if (!faviconUrl) return;

    // Keep the original icon from index.html if the uploaded file is unavailable.
    const preload = new Image();
    let active = true;
    let dynamicLink;
    let originals = [];

    preload.onload = () => {
      if (!active) return;
      originals = Array.from(document.head.querySelectorAll('link[rel~="icon"]'));
      originals.forEach((link) => link.remove());

      dynamicLink = document.createElement("link");
      dynamicLink.rel = "icon";
      dynamicLink.type = "image/png";
      dynamicLink.href = faviconUrl;
      document.head.appendChild(dynamicLink);
    };
    preload.src = faviconUrl;

    // Restore default icon after removal, replacement or unmount.
    return () => {
      active = false;
      preload.onload = null;
      dynamicLink?.remove();
      originals.forEach((link) => document.head.appendChild(link));
    };
  }, [faviconUrl]);

  return null;
}
