import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "Trackr",
    short_name: "Trackr",
    description: "Magkano pa ang pwede today?",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#e9eef5",
    theme_color: "#e9eef5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
