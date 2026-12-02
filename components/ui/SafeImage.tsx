'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { getSafeImageSrc } from '@/lib/utils';

export interface SafeImageProps extends Omit<ImageProps, 'src'> {
  src: string | null | undefined;
  fallbackSrc?: string;
}

export function SafeImage({
  src,
  fallbackSrc = '/images/games/default-tournament.svg',
  alt,
  unoptimized,
  ...props
}: SafeImageProps) {
  const safeInitial = getSafeImageSrc(src, fallbackSrc);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = failedSrc === safeInitial ? fallbackSrc : safeInitial;

  const isSvg = imgSrc.endsWith('.svg') || imgSrc.startsWith('data:image/svg');

  return (
    <Image
      {...props}
      src={imgSrc}
      alt={alt}
      unoptimized={unoptimized ?? isSvg}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setFailedSrc(safeInitial);
        }
      }}
    />
  );
}
