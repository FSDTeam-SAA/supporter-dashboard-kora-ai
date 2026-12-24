"use client";
import { useEffect, useRef } from "react";
import { startKoraSphere } from "@/lib/kora-sphere";

/** The Kora Sphere used on the admin and business owner brain pages. Fills its box, centred. */
export function KoraSphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    return canvas ? startKoraSphere(canvas, ballRef.current) : undefined;
  }, []);
  return (
    <div className="kr-sphere-wrap" aria-hidden="true">
      <div className="kr-sphere">
        <div ref={ballRef} className="kr-sphere-ball">
          <canvas ref={canvasRef} />
        </div>
        <span className="kr-sphere-shadow" />
      </div>
    </div>
  );
}
