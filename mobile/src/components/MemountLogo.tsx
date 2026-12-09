import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface MemountLogoProps {
  size?: number;
  badge?: boolean;
  strokeColor?: string;
}

/**
 * Tanda merek Memount yang sama persis dengan prototipe Figma:
 * lencana hijau rimba gelap (#173824 -> #0D2115), puncak kembar geometris huruf M
 * bergaris ganda berwarna emas hangat (#C8AE6B), jalur pendakian kurva S menuju pelana,
 * serta cincin penanda puncak di sudut kanan atas.
 */
export function MemountLogo({ size = 40, badge = true, strokeColor }: MemountLogoProps) {
  const stroke = strokeColor ?? (badge ? '#C8AE6B' : '#234F32');
  const strokeWidth = size <= 28 ? 2.6 : 2.15;

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {badge ? (
        <>
          <Defs>
            <LinearGradient id="mmNativeBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#173824" />
              <Stop offset="100%" stopColor="#0D2115" />
            </LinearGradient>
          </Defs>
          <Rect width="64" height="64" rx="14" fill="url(#mmNativeBg)" />
        </>
      ) : null}

      <G stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12.5 49 L24.5 17.5 L32 33.5 L39.5 17.5 L51.5 49" />
        <Path d="M12.5 49 L24.5 49" />
        <Path d="M39.5 49 L51.5 49" />
        <Path d="M18.5 49 L24.5 31.5 L27.8 36.2" />
        <Path d="M45.5 49 L39.5 31.5 L35.8 37.2" />
        <Path d="M24.5 49 C33.2 48.2 33.6 43.4 28.8 41.2 C24.6 39.2 25.4 35.0 32 33.5" />
        <Path d="M39.5 49 C40.2 45.2 37.8 41.8 33.8 39.8 C30.8 38.2 31.2 35.8 34.8 34.4" />
        <Circle cx="46.2" cy="18.8" r={size <= 28 ? 2.8 : 2.5} />
      </G>
    </Svg>
  );
}
