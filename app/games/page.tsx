import Link from "next/link";
import { Compass, Puzzle, Gamepad2, Home } from "lucide-react";
import SiteNav from "../components/geonaija/SiteNav";
import SiteFooter from "../components/geonaija/SiteFooter";

const games = [
  {
    Icon: Compass,
    title: "State Quiz",
    description: "Test your knowledge of governors, capitals, and resources — built from real, verified data.",
    href: "/games/quiz",
  },
  {
    Icon: Puzzle,
    title: "Map Puzzle",
    description: "Piece together the map of Nigeria, state by state — no timer, just get all 37 right.",
    href: "/games/puzzle",
  },
  {
    Icon: Gamepad2,
    title: "Find the State",
    description: "Race the clock to click the right state on the map before time runs out.",
    href: "/games/find-state",
  },
  {
    Icon: Home,
    title: "GeoNaija Life",
    description: "Match farmers, entrepreneurs, geologists and travellers to the right state — where would you build your life?",
    href: "/games/life",
  },
];

export default function GamesPage() {
  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/games" />

      <div className="mx-auto max-w-4xl p-5 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Games</h1>
        <p className="mt-2 text-sm text-muted">Learn Nigeria&apos;s states while you play — pick a game below.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {games.map((g) => (
            <div key={g.href} className="flex flex-col rounded-xl border border-border bg-white p-5 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-mint text-primary">
                <g.Icon className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h2 className="mt-3 font-display text-base font-semibold text-ink">{g.title}</h2>
              <p className="mt-1 flex-1 text-sm text-muted">{g.description}</p>
              <Link
                href={g.href}
                className="mt-4 rounded-lg bg-primary px-4 py-2 text-center text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Play Now
              </Link>
            </div>
          ))}
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}