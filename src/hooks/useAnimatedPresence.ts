import { useEffect, useState } from 'react';

export function useAnimatedPresence(isOpen: boolean, durationMs = 190) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    } else {
      setIsVisible(false);
      const timer = window.setTimeout(() => {
        setShouldRender(false);
      }, Math.max(0, durationMs));
      return () => window.clearTimeout(timer);
    }
  }, [durationMs, isOpen]);

  return { shouldRender, isVisible };
}
