import React, { useState, useEffect } from 'react';

interface AssetImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
}

export function AssetImage({ src, ...props }: AssetImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(undefined);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      if (!src) {
        setResolvedSrc(undefined);
        return;
      }
      if (src.startsWith('data:image')) {
        setResolvedSrc(src);
        return;
      }
      if (typeof window !== 'undefined' && window.api?.app?.readAsset) {
        try {
          const base64Url = await window.api.app.readAsset(src);
          if (isMounted) setResolvedSrc(base64Url || src);
        } catch (e) {
          if (isMounted) setResolvedSrc(src);
        }
      } else {
        setResolvedSrc(src);
      }
    }
    load();
    return () => { isMounted = false; };
  }, [src]);

  if (!resolvedSrc) return null;
  return <img src={resolvedSrc} {...props} />;
}
