import { useEffect, useRef } from "react";
import video from "../../assets/fx/ecografia.mp4";
import poster from "../../assets/fx/ecografia.webp";

/** Recreación animada de una ecografía. Es un vídeo corto ya renderizado. */
export default function Ultrasound({ className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} aria-hidden muted loop playsInline preload="none" poster={poster} src={video} className={"block h-full w-full object-contain " + className} />;
}
