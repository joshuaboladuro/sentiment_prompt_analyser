"use client";

import { motion, useAnimationControls, useReducedMotion, useTransform } from "framer-motion";
import { useRef } from "react";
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

/** Blinks on its own, watches the pointer, leans in when it is hovered and reacts to a click. */
export function AnimatedFace({ label, color }: { label: Label; color: string }) {
  const face = useRef<HTMLDivElement>(null);
  const gaze = useGaze(face);
  const reaction = useAnimationControls();
  const slideX = useTransform(gaze.x, (x) => x * SLIDE);
  const slideY = useTransform(gaze.y, (y) => y * SLIDE);
  const tip = useTransform(gaze.x, (x) => x * TIP_DEGREES);

  return (
    <motion.div
      ref={face}
      aria-hidden
      animate={reaction}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.92 }}
      onTap={() => reaction.start({ ...REACTION[label], transition: { duration: 0.6 } })}
      style={{ rotate: tip }}
      className="cursor-pointer"
    >
      <motion.svg
        width="96"
        height="96"
        viewBox="0 0 120 120"
        initial={{ scale: 0.7, rotate: -8, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 14 }}
      >
        <motion.circle
          cx="60"
          cy="60"
          r="54"
          fill={color}
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "60px 60px" }}
        />
        <motion.g style={{ x: slideX, y: slideY }}>
          <Eyes label={label} />
          <Mouth label={label} />
          {label === "negative" && <Tear />}
        </motion.g>
        {label === "positive" && <Sparkles color={color} />}
      </motion.svg>
    </motion.div>
  );
}

function Eyes({ label }: { label: Label }) {
  if (label === "positive") {
    return (
      <g fill="white">
        <motion.path
          d="M 38 50 Q 44 42, 50 50"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        />
        <motion.path
          d="M 70 50 Q 76 42, 82 50"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        />
      </g>
    );
  }
  return (
    <g fill="white">
      <motion.ellipse
        cx="44"
        cy="50"
        rx="5"
        ry="6"
        animate={{ scaleY: [1, 0.1, 1] }}
        transition={{ duration: 0.25, delay: 2, repeat: Infinity, repeatDelay: 3.5 }}
        style={{ transformOrigin: "44px 50px" }}
      />
      <motion.ellipse
        cx="76"
        cy="50"
        rx="5"
        ry="6"
        animate={{ scaleY: [1, 0.1, 1] }}
        transition={{ duration: 0.25, delay: 2, repeat: Infinity, repeatDelay: 3.5 }}
        style={{ transformOrigin: "76px 50px" }}
      />
    </g>
  );
}

function Mouth({ label }: { label: Label }) {
  const paths: Record<Label, string> = {
    positive: "M 38 76 Q 60 96, 82 76",
    neutral: "M 42 80 L 78 80",
    negative: "M 38 86 Q 60 70, 82 86",
  };
  return (
    <motion.path
      d={paths[label]}
      stroke="white"
      strokeWidth="4.5"
      strokeLinecap="round"
      fill="none"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.4, ease: "easeOut" }}
    />
  );
}

function Sparkles({ color }: { color: string }) {
  const positions = [
    { x: 12, y: 22, delay: 0.5 },
    { x: 102, y: 18, delay: 0.7 },
    { x: 100, y: 96, delay: 0.9 },
  ];
  return (
    <g fill={color}>
      {positions.map((p, i) => (
        <motion.path
          key={i}
          d={`M ${p.x} ${p.y - 5} L ${p.x + 1.5} ${p.y - 1.5} L ${p.x + 5} ${p.y} L ${p.x + 1.5} ${p.y + 1.5} L ${p.x} ${p.y + 5} L ${p.x - 1.5} ${p.y + 1.5} L ${p.x - 5} ${p.y} L ${p.x - 1.5} ${p.y - 1.5} Z`}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 1] }}
          transition={{ duration: 0.6, delay: p.delay }}
        />
      ))}
    </g>
  );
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
