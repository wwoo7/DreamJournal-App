// Live waveform — rounded SVG bars centered on a midline, driven by recorder
// amplitude. Pink on Record, periwinkle on Chat (color from the palette). Bars are
// derived from the amplitude history, left-padded so the field is always full.
import Svg, { Rect } from 'react-native-svg';

export interface WaveformProps {
  amplitudes: number[];
  color: string;
  width?: number;
  height?: number;
  barWidth?: number;
  gap?: number;
  testID?: string;
}

function toBars(amplitudes: number[], count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const src = amplitudes[amplitudes.length - count + i];
    // Never let a non-finite value reach the SVG: a NaN/Infinity bar height makes CALayer
    // throw ("position contains NaN") and hard-crashes the app. `== null` does NOT catch
    // NaN, so check isFinite and clamp to [0,1].
    out.push(Number.isFinite(src) ? Math.min(1, Math.max(0, src)) : 0.08);
  }
  return out;
}

export function Waveform({
  amplitudes,
  color,
  width = 300,
  height = 120,
  barWidth = 4,
  gap = 3,
  testID,
}: WaveformProps) {
  const w = Number.isFinite(width) && width > 0 ? width : 300;
  const hgt = Number.isFinite(height) && height > 0 ? height : 120;
  const count = Math.max(1, Math.floor(w / (barWidth + gap)));
  const bars = toBars(amplitudes, count);
  const mid = hgt / 2;

  return (
    <Svg width={w} height={hgt} testID={testID}>
      {bars.map((a, i) => {
        // Hann window — tall in the center, tapering to the edges (the mockup's soft
        // centered envelope). Clamp the sine to ≥0 BEFORE the fractional power: at the last
        // bar (count-dependent) float rounding can push the angle a hair past π, making sin
        // slightly negative — and a negative base to `** 1.4` is NaN, which crashes the SVG
        // layer ("CALayer position contains NaN"). Crashed on iPhone 11 (count=48) only.
        const window = count > 1 ? Math.max(0, Math.sin((Math.PI * i) / (count - 1))) ** 1.4 : 1;
        const rawH = a * window * hgt * 0.92;
        const h = Number.isFinite(rawH) ? Math.max(barWidth, rawH) : barWidth;
        const x = i * (barWidth + gap);
        const op = Number.isFinite(window) ? 0.5 + 0.45 * window : 0.5;
        return (
          <Rect
            key={i}
            x={x}
            y={mid - h / 2}
            width={barWidth}
            height={h}
            rx={barWidth / 2}
            fill={color}
            opacity={op}
          />
        );
      })}
    </Svg>
  );
}
