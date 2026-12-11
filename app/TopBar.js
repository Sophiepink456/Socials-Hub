"use client";
// The black bar along the top. On the sign-in page it shows just the Elevation logo, on the
// left where "Marketing Hub" usually is.
import { usePathname } from "next/navigation";

export default function TopBar() {
  const signIn = usePathname() === "/login";
  /* eslint-disable @next/next/no-img-element */
  if (signIn) {
    return (
      <header className="bar">
        <img src="/brand26/logo-white.svg" alt="Elevation" className="bar-logo" />
      </header>
    );
  }
  return (
    <header className="bar">
      <a href="/marketing" className="brand">
        <span className="dot" aria-hidden="true" />
        Marketing Hub
      </a>
      <a href="/" title="Elevation Hub home">
        <img src="/brand26/logo-white.svg" alt="Elevation Hub home" className="bar-logo" />
      </a>
    </header>
  );
}
