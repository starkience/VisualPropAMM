"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function FlashOnChange({
  trigger,
  direction = "up",
  className = "",
  children,
}: {
  trigger: number | string | bigint;
  direction?: "up" | "down" | "auto";
  className?: string;
  children: ReactNode;
}) {
  const prev = useRef(trigger);
  const [flashClass, setFlashClass] = useState("");

  useEffect(() => {
    if (prev.current === trigger) return;
    let dir = direction;
    if (direction === "auto" && typeof trigger === typeof prev.current) {
      if (typeof trigger === "bigint" && typeof prev.current === "bigint") {
        dir = trigger > prev.current ? "up" : "down";
      } else if (typeof trigger === "number" && typeof prev.current === "number") {
        dir = trigger > prev.current ? "up" : "down";
      } else {
        dir = "up";
      }
    }
    setFlashClass(dir === "down" ? "flash-down" : "flash-up");
    const id = setTimeout(() => setFlashClass(""), 650);
    prev.current = trigger;
    return () => clearTimeout(id);
  }, [trigger, direction]);

  return <span className={`${className} ${flashClass}`.trim()}>{children}</span>;
}
