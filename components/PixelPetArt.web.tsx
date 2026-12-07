import { Asset } from 'expo-asset';
import { useState } from 'react';

import type { PixelPetArtProps } from './PixelPetArt';

export function PixelPetArt({ source, size, fallback }: PixelPetArtProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    <img
      alt=""
      draggable={false}
      src={Asset.fromModule(source).uri}
      onError={() => setFailed(true)}
      style={{ width: size, height: size * 0.9, objectFit: 'contain', imageRendering: 'pixelated' }}
    />
  );
}
