import { MotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero, type SplashPhase } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { Roles } from "@/components/landing/Roles";
import { Splash } from "@/components/landing/Splash";
import { useReduced } from "@/hooks/useReduced";

export default function Landing() {
  const reduced = useReduced();
  // Visitors who ask for less motion skip the splash entirely.
  const [splash, setSplash] = useState<SplashPhase>(() => (reduced ? "off" : "on"));
  const islandRef = useRef<HTMLDivElement>(null);

  // Keep the page still and at the top until the loader has landed.
  const locked = splash !== "off";
  useEffect(() => {
    if (!locked) return;
    window.scrollTo(0, 0);
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [locked]);

  return (
    <MotionConfig reducedMotion="user">
      <div id="top">
        <Nav />
        <main>
          <Hero splash={splash} islandRef={islandRef} reduced={reduced} />
          <Roles />
          <Features />
        </main>
        <Footer />
      </div>
      {splash !== "off" && <Splash islandRef={islandRef} onFly={() => setSplash("fly")} onDone={() => setSplash("off")} />}
    </MotionConfig>
  );
}
