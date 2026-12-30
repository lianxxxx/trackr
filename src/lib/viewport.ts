import type { Viewport } from "next";

export const appViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android: keep the quick add line above the keyboard.
  interactiveWidget: "resizes-content",
};
