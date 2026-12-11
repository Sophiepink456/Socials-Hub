import localFont from "next/font/local";
import "./globals.css";
import TopBar from "./TopBar";

const area = localFont({
  src: [
    { path: "./fonts/Area-SemiBold.otf", weight: "600" },
    { path: "./fonts/Area-Bold.otf", weight: "700" },
  ],
  variable: "--font-area",
});

export const metadata = {
  title: "Marketing Hub · Elevation",
  description: "Pick a design, fill in the details, download the post.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={area.variable}>
      <body>
        <TopBar />
        {children}
      </body>
    </html>
  );
}
