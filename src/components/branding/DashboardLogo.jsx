import React from "react";
import useGeneralSettings, { useLogoSource } from "../../hooks/useGeneralSettings";

// Use in the existing dashboard header in place of the old logo image.
// Pass its existing imported logo, className and alt to preserve layout.
export default function DashboardLogo({
  fallback,
  className = "h-10 w-auto object-contain",
  alt = "Dashboard logo",
  ...imageProps
}) {
  const { data } = useGeneralSettings();
  const { src, onError } = useLogoSource(data?.dashboardLogoUrl, fallback);
  if (!src) return <span className="font-semibold">Aasthabank</span>;
  return <img {...imageProps} src={src} onError={onError} alt={alt} className={className} />;
}
