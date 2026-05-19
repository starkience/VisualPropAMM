"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimationFrame } from "framer-motion";

type Props = {
  value: number;
  format: (v: number) => string;
  className?: string;
  durationMs?: number;
  flashOnChange?: boolean;
};

export function AnimatedNumber({
  value,
  format,
  className,
  durationMs = 420,
  flashOnChange = true,
}: Props) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const toRef = useRef(value);
  const startRef = useRef<number | null>(null);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    if (value === toRef.current) return;
    if (flashOnChange) {
      setFlash(value > toRef.current ? "up" : "down");
      const t = setTimeout(() => setFlash(null), 700);
      // cleanup managed by next effect-run
      return () => clearTimeout(t);
    }
    fromRef.current = display;
    toRef.current = value;
    startRef.current = null;
  }, [value, display, flashOnChange]);

  // separate effect to update animation refs (so flash effect runs cleanly)
  useEffect(() => {
    fromRef.current = display;
    toRef.current = value;
    startRef.current = null;
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  useAnimationFrame((time) => {
    if (startRef.current === null) startRef.current = time;
    const elapsed = time - startRef.current;
    if (elapsed >= durationMs) {
      if (display !== toRef.current) setDisplay(toRef.current);
      return;
    }
    const t = elapsed / durationMs;
    // easeOutCubic
    const eased = 1 - Math.pow(1 - t, 3);
    const next = fromRef.current + (toRef.current - fromRef.current) * eased;
    setDisplay(next);
  });

  return (
    <motion.span
      className={`${className ?? ""} ${flash === "up" ? "flash-up" : ""} ${flash === "down" ? "flash-down" : ""}`}
    >
      {format(display)}
    </motion.span>
  );
}
