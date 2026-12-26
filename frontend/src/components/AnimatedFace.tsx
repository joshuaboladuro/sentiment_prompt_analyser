"use client";

import { motion, useAnimationControls, useReducedMotion, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";
import type { Label } from "@/analysis/types";
import { useGaze } from "./useGaze";

/** How far the features slide and the head tips when the pointer is right over to one side. */
const SLIDE = 9;
const TIP_DEGREES = 9;

/** What each face does when it is clicked or tapped. */
const REACTION = {
  positive: { y: [0, -14, 0, -7, 0], rotate: [0, -8, 8, 0] },
  neutral: { rotate: [0, -14, 14, -7, 0] },
  negative: { x: [0, -7, 7, -5, 5, 0] },
};

/** Every mouth is one curve with the same points, so one can bend into another. */
const MOUTH: Record<Label, string> = {
  positive: "M 38 76 Q 60 96 82 76",
  neutral: "M 42 80 Q 60 80 78 80",
  negative: "M 38 86 Q 60 70 82 86",
};

/** How long one mood takes to turn into another. */
const BLEND = { duration: 0.3, ease: "easeOut" } as const;

/**
 * Blinks on its own, watches the pointer, leans in when it is hovered and reacts to a click.
 * It is one face throughout: a new label recolours and reshapes it, so it never blinks out.
 */
export function AnimatedFace({ label, color }: { label: Label; color: string }) {
  // The outside stays still. Measuring or hovering a part that moves would make it chase itself.
  const outside = useRef<HTMLDivElement>(null);
  const gaze = useGaze(outside);
  const reaction = useAnimationControls();
  const slideX = useTransform(gaze.x, (x) => x * SLIDE);
  const slideY = useTransform(gaze.y, (y) => y * SLIDE);
  const tip = useTransform(gaze.x, (x) => x * TIP_DEGREES);

  return (
    <motion.div
      ref={outside}
      aria-hidden
      // Framer Motion makes anything that can be pressed a tab stop, and this is only decoration.
      tabIndex={-1}
      initial="rest"
      whileHover="near"
      whileTap="pressed"
      onTap={() => reaction.start({ ...REACTION[label], transition: { duration: 0.6 } })}
      className="cursor-pointer rounded-full"
    >
      <motion.div
        variants={{ rest: { scale: 1 }, near: { scale: 1.12 }, pressed: { scale: 0.92 } }}
        style={{ rotate: tip }}
      >
        <motion.svg width="96" height="96" viewBox="0 0 120 120" animate={reaction}>
          <g fill={color} className="transition-[fill] duration-300">
            <motion.circle
              cx="60"
              cy="60"
              r="54"
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "60px 60px" }}
            />
            <Fade shown={label === "positive"}>
              <Sparkles />
            </Fade>
          </g>
          <motion.g style={{ x: slideX, y: slideY }}>
            <Fade shown={label === "positive"}>
              <SmilingEyes />
            </Fade>
            <Fade shown={label !== "positive"}>
              <OpenEyes />
            </Fade>
            <motion.path
              stroke="white"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
              initial={false}
              animate={{ d: MOUTH[label] }}
              transition={BLEND}
            />
            <Fade shown={label === "negative"}>
              <Tear />
            </Fade>
          </motion.g>
        </motion.svg>
      </motion.div>
    </motion.div>
  );
}

function Fade({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: shown ? 1 : 0 }} transition={BLEND}>
      {children}
    </motion.g>
  );
}

function SmilingEyes() {
  return (
    <g stroke="white" strokeWidth="4" strokeLinecap="round" fill="none">
      <path d="M 38 50 Q 44 42, 50 50" />
      <path d="M 70 50 Q 76 42, 82 50" />
    </g>
  );
}

function OpenEyes() {
  return (
    <g fill="white">
      {[44, 76].map((x) => (
        <motion.ellipse
          key={x}
          cx={x}
          cy="50"
          rx="5"
          ry="6"
          animate={{ scaleY: [1, 0.1, 1] }}
          transition={{ duration: 0.25, delay: 2, repeat: Infinity, repeatDelay: 3.5 }}
          style={{ transformOrigin: `${x}px 50px` }}
        />
      ))}
    </g>
  );
}

/** Four pointed stars around the edge of the face. */
function Sparkles() {
  return ["12 22", "102 18", "100 96"].map((place) => (
    <path
      key={place}
      transform={`translate(${place})`}
      d="M 0 -5 L 1.5 -1.5 L 5 0 L 1.5 1.5 L 0 5 L -1.5 1.5 L -5 0 L -1.5 -1.5 Z"
    />
  ));
}

const TEAR_PATH = "M 44 62 Q 42 70, 44 76 Q 46 70, 44 62 Z";
const TEAR_COLOR = "#60a5fa";

function Tear() {
  // Reduced motion stops the fall but not the fade, which would leave the tear blinking in place.
  const still = useReducedMotion();
  if (still) return <path d={TEAR_PATH} fill={TEAR_COLOR} />;

  return (
    <motion.path
      d={TEAR_PATH}
      fill={TEAR_COLOR}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: [0, 1, 1, 0], y: [-6, 0, 8, 16] }}
      transition={{ duration: 2.2, delay: 0.7, repeat: Infinity, repeatDelay: 1 }}
    />
  );
}
