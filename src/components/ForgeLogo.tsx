import Svg, { Circle, Path, Rect } from 'react-native-svg';

const ANVIL =
  'M182 429 C280 430 340 410 395 387 L842 387 L842 497 C760 500 710 520 695 565 L673 635 L768 635 ' +
  'Q787 635 787 654 L787 711 L299 711 L299 654 Q299 635 318 635 L412 635 L388 560 ' +
  'C370 515 330 500 290 493 C240 480 200 460 182 429 Z';
const STAR = 'M512 206 L527 261 L582 276 L527 291 L512 346 L497 291 L442 276 L497 261 Z';

/** The Forge mark: an anvil with the F centred on it and a spark above. Same art as the app icon. */
export function ForgeLogo({ size = 64, letter = '#12171C' }: { size?: number; letter?: string }) {
  return (
    <Svg width={size} height={size * (520 / 700)} viewBox="160 196 700 520" accessibilityLabel="Forge">
      <Path d={ANVIL} fill="#FF7A1A" />
      <Rect x={433} y={415} width={49} height={179} fill={letter} />
      <Rect x={433} y={415} width={159} height={45} fill={letter} />
      <Rect x={433} y={485} width={135} height={41} fill={letter} />
      <Path d={STAR} fill="#FFC93C" />
      <Circle cx={412} cy={301} r={11} fill="#FFC93C" />
      <Circle cx={614} cy={291} r={13} fill="#FFC93C" />
    </Svg>
  );
}
