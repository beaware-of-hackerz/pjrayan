import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import GameApp from "@/game/Game";
import { Loading } from "@/game/ui";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Pocket Journey — Your Pokémon Adventure" },
    { name: "description", content: "Choose your starter, explore Kanto, catch Pokémon, challenge eight gyms and become Champion. Your Pocket Journey adventure is saved automatically." },
    { property: "og:title", content: "Pocket Journey — Your Pokémon Adventure" },
    { property: "og:description", content: "A playable Pokémon adventure across Kanto, from your first partner to the Pokémon League." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});
function Index() {
  return <ClientOnly fallback={<Loading />}><GameApp /></ClientOnly>;
}
