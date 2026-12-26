"use client";

import { useEffect, useState } from "react";

const SLOW_AFTER_SECONDS = 10;

export function LoadingState() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <h2 className="text-2xl font-semibold tracking-tight">Читаем встречу</h2>
      <p className="mt-2 text-ink-soft tabular-nums">
        {seconds < SLOW_AFTER_SECONDS
          ? `Прошло ${seconds} с`
          : `Прошло ${seconds} с. Длинный текст может занять до минуты.`}
      </p>
      {/* Строки, по которым проходит маркер: форма будущего результата. */}
      <div aria-hidden className="mt-8 space-y-4">
        {["w-full", "w-11/12", "w-2/3", "w-5/6"].map((width, index) => (
          <div key={width} className={`h-5 overflow-hidden bg-rule ${width}`}>
            <div
              className="marker-stroke h-full bg-marker"
              style={{ animationDelay: `${index * 0.35}s` }}
            />
          </div>
        ))}
      </div>
    </>
  );
}
