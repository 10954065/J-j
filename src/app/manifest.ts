import type { MetadataRoute } from "next";

/** Install metadata so "Add to home screen" uses the Jay Jordans monogram and house colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jay Jordans Apartments",
    short_name: "Jay Jordans",
    description: "A private hillside residence in Aburi, Ghana, booked directly with our team.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2efe7",
    theme_color: "#1e2924",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
