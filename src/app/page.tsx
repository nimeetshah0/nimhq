import { About } from "@/components/about";
import { Hero } from "@/components/hero";
import { Notes } from "@/components/notes";
import { OpenSource } from "@/components/open-source";
import { Products } from "@/components/products";

// GitHub data is cached with `use cache` + `cacheLife('hours')` in src/lib,
// so this page is served from the static shell and refreshed in the
// background. See src/lib/github.ts.
export default function Home() {
  return (
    <>
      <Hero />
      <Products />
      <OpenSource />
      <Notes />
      <About />
    </>
  );
}
