import React, { useEffect, useRef, useState } from 'react';

interface AutoFitTextProps {
  text: string;
  maxFontSize?: number;   // px
  minFontSize?: number;   // px
  className?: string;
  style?: React.CSSProperties;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
}

/**
 * AutoFitText — automatically shrinks text to fit its container.
 * Prevents overflow for long school names and student names on ID cards.
 */
export function AutoFitText({
  text,
  maxFontSize = 16,
  minFontSize = 7,
  className = '',
  style = {},
  as: Tag = 'span',
}: AutoFitTextProps) {
  const containerRef = useRef<HTMLElement>(null);
  const [fontSize, setFontSize] = useState(maxFontSize);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Reset to max and binary search for best fit
    let lo = minFontSize;
    let hi = maxFontSize;
    let best = minFontSize;

    el.style.fontSize = `${hi}px`;
    if (el.scrollWidth <= el.clientWidth) {
      setFontSize(hi);
      return;
    }

    // Binary search for the largest font size that fits
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      el.style.fontSize = `${mid}px`;
      if (el.scrollWidth <= el.clientWidth) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    setFontSize(best);
  }, [text, maxFontSize, minFontSize]);

  return (
    <Tag
      ref={containerRef as React.RefObject<any>}
      className={`block overflow-hidden whitespace-nowrap ${className}`}
      style={{ ...style, fontSize: `${fontSize}px` }}
    >
      {text}
    </Tag>
  );
}
