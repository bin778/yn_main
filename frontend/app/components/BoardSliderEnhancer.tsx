'use client';

import { useEffect, useRef } from 'react';

import { BOARD_SLIDER_CLASS } from '../lib/boardSliderConstants';

type BoardSliderEnhancerProps = {
  safeHtml: string;
};

/** 바로 앞 형제 요소(본문 컨테이너) 안의 슬라이더에만 Swiper를 적용한다. */
export default function BoardSliderEnhancer({ safeHtml }: BoardSliderEnhancerProps) {
  const sentinelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = sentinelRef.current?.previousElementSibling;
    if (!container) return;
    if (!safeHtml.includes(BOARD_SLIDER_CLASS)) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    import('../lib/boardSlider')
      .then(({ mountBoardSliders, destroyBoardSliders }) => {
        if (disposed) return;
        mountBoardSliders(container);
        cleanup = () => destroyBoardSliders(container);
      })
      .catch(error => {
        console.error('Failed to load board slider.', error);
      });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [safeHtml]);

  return <span ref={sentinelRef} hidden />;
}
