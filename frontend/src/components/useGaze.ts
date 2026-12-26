import { useMotionValue, useReducedMotion, useSpring, type MotionValue } from "framer-motion";
import { useEffect, type RefObject } from "react";

const SPRING = { stiffness: 150, damping: 16 };
/** How far away the pointer is, in pixels, when the face is looking all the way over. */
const FULL_TURN = 260;

const clamp = (value: number) => Math.min(Math.max(value, -1), 1);

/** Which way the pointer lies from an element, from -1 to 1 on each axis. Still for reduced motion. */
export function useGaze(target: RefObject<Element | null>): {
  x: MotionValue<number>;
  y: MotionValue<number>;
} {
  const still = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  useEffect(() => {
    if (still) return;
    const follow = (event: PointerEvent) => {
      const box = target.current?.getBoundingClientRect();
      if (!box) return;
      pointerX.set(clamp((event.clientX - box.left - box.width / 2) / FULL_TURN));
      pointerY.set(clamp((event.clientY - box.top - box.height / 2) / FULL_TURN));
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [still, target, pointerX, pointerY]);

  return { x: useSpring(pointerX, SPRING), y: useSpring(pointerY, SPRING) };
}
