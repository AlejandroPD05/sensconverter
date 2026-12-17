"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Reveals the children marked `data-reveal` with a short rise. `onLoad` plays
 * it once on mount (the hero); otherwise it waits for the block to scroll in.
 * Content is visible without JavaScript and with reduced motion: GSAP only
 * animates *from* an offset, it never hides anything up front in CSS.
 */
export function Reveal({
  children,
  as: Tag = "div",
  className,
  onLoad = false,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  onLoad?: boolean;
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", root.current);
        if (!items.length) return;
        gsap.from(items, {
          y: 22,
          autoAlpha: 0,
          duration: 0.9,
          ease: "expo.out",
          stagger: 0.08,
          clearProps: "transform,opacity,visibility",
          scrollTrigger: onLoad
            ? undefined
            : { trigger: root.current, start: "top 85%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <Tag ref={root} className={className}>
      {children}
    </Tag>
  );
}
