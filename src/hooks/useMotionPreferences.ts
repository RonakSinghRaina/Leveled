import { useEffect, useState } from 'react';

export function useMotionPreferences() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(hover: none), (pointer: coarse)');

    const update = () => {
      setPrefersReducedMotion(motionQuery.matches);
      setIsTouchDevice(pointerQuery.matches);
    };

    update();
    motionQuery.addEventListener('change', update);
    pointerQuery.addEventListener('change', update);
    return () => {
      motionQuery.removeEventListener('change', update);
      pointerQuery.removeEventListener('change', update);
    };
  }, []);

  return {
    prefersReducedMotion,
    isTouchDevice,
    allowTilt: !prefersReducedMotion && !isTouchDevice,
  };
}
