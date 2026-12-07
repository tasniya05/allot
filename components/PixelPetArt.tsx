import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { convertIndexedToRgb, decode } from 'fast-png';
import { useEffect, useState } from 'react';
import { PixelRatio } from 'react-native';

import { Path, Svg } from '@/components/ui/primitives/Svg';

export type PixelPetArtProps = { source: number; size: number; fallback: React.ReactNode };
type PixelArt = { width: number; height: number; paths: [string, string][] };
const artCache = new Map<number, Promise<PixelArt>>();

async function loadArt(source: number): Promise<PixelArt> {
  const asset = await Asset.fromModule(source).downloadAsync();
  if (!asset.localUri) throw new Error('Sprite unavailable');
  const png = decode(await new File(asset.localUri).bytes());
  const { width, height } = png;
  const data = png.palette ? convertIndexedToRgb(png) : png.data;
  const channels = data.length / (width * height);
  if (channels < 1 || channels > 4 || !Number.isInteger(channels))
    throw new Error('Unsupported sprite format');
  const divisor = png.depth === 16 ? 257 : 1;
  const paths = new Map<string, string>();
  for (let y = 0; y < height; y++) {
    let runStart = 0;
    let runColor = '';
    for (let x = 0; x <= width; x++) {
      let color = '';
      if (x < width) {
        const i = (y * width + x) * channels;
        const gray = channels < 3;
        const r = Math.round(data[i] / divisor);
        const g = gray ? r : Math.round(data[i + 1] / divisor);
        const b = gray ? r : Math.round(data[i + 2] / divisor);
        const a = channels % 2 === 0 ? data[i + channels - 1] / (255 * divisor) : 1;
        if (a > 0) color = `rgba(${r},${g},${b},${a})`;
      }
      if (color !== runColor) {
        if (runColor) {
          const runWidth = x - runStart;
          paths.set(
            runColor,
            `${paths.get(runColor) ?? ''}M${runStart} ${y}h${runWidth}v1h-${runWidth}Z`,
          );
        }
        runStart = x;
        runColor = color;
      }
    }
  }
  return { width, height, paths: [...paths] };
}

export function PixelPetArt({ source, size, fallback }: PixelPetArtProps) {
  const [art, setArt] = useState<PixelArt>();
  useEffect(() => {
    let mounted = true;
    let pending = artCache.get(source);
    if (!pending) {
      pending = loadArt(source);
      artCache.set(source, pending);
    }
    void pending.then(
      (result) => {
        if (mounted) setArt(result);
      },
      () => artCache.delete(source),
    );
    return () => {
      mounted = false;
    };
  }, [source]);
  if (!art) return fallback;

  // Paint source pixels as flat blocks, aligned to device pixels rather than filtering a bitmap.
  const density = PixelRatio.get();
  const maxScale = Math.min(size / art.width, (size * 0.9) / art.height);
  const scale = Math.floor(maxScale * density) / density || maxScale;
  return (
    <Svg
      width={art.width * scale}
      height={art.height * scale}
      viewBox={`0 0 ${art.width} ${art.height}`}
    >
      {art.paths.map(([fill, d]) => (
        <Path key={fill} fill={fill} d={d} />
      ))}
    </Svg>
  );
}
