import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

type IconProps = { size?: number; color?: string; stroke?: string };

const OUT = '#0C1014';

export function FlameIcon({ size = 24, color = '#FF7A1A' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2c1 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2.6 1.2-4 2.4-5.2.3 1.7 1 2.7 2 3.2C11 8.5 11 5 12 2z"
        fill={color}
        stroke={OUT}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path d="M12 12.5c1.2 1.2 2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3.8-2.3 2-3.5z" fill="#FFE08A" />
    </Svg>
  );
}

export function BoltIcon({ size = 24, color = '#FFC93C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M13.5 2 4.5 13.5h6L9.5 22l9-12h-6l1-8z"
        fill={color}
        stroke={OUT}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FuelIcon({ size = 24, color = '#F0524F' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M6 6.5 9 3.5h7.5A1.5 1.5 0 0 1 18 5v15a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V6.5z"
        fill={color}
        stroke={OUT}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path d="M9 10l6 7M15 10l-6 7" stroke={OUT} strokeWidth={1.6} strokeLinecap="round" />
      <Rect x={11} y={4.8} width={4} height={2} rx={0.6} fill="#FFD2D1" />
    </Svg>
  );
}

export function StarIcon({ size = 24, color = '#FFC93C', stroke = OUT }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8z"
        fill={color}
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LockIcon({ size = 24, color = '#5D6B78' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke={color} strokeWidth={2.6} fill="none" />
      <Rect x={5} y={10} width={14} height={11} rx={2.5} fill={color} />
      <Circle cx={12} cy={15.5} r={1.8} fill="#1C232A" />
    </Svg>
  );
}

export function TrophyIcon({ size = 24, color = '#FFC93C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill={color} stroke={OUT} strokeWidth={1.5} />
      <Path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" stroke={OUT} strokeWidth={1.5} fill="none" />
      <Path d="M10 14h4v3h-4z" fill={color} stroke={OUT} strokeWidth={1.5} />
      <Rect x={7.5} y={17} width={9} height={3.5} rx={1} fill={color} stroke={OUT} strokeWidth={1.5} />
    </Svg>
  );
}

export function CheckIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="m5 12.5 4.5 4.5L19 7.5" stroke={color} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

export function CloseIcon({ size = 24, color = '#9AA6B2' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 6l12 12M18 6 6 18" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function PathIcon({ size = 24, color = '#FF7A1A' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-8.5z" fill={color} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
}

export function ShieldIcon({ size = 24, color = '#3A9EE8' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2.5 20 5.5v6c0 5-3.5 8.6-8 10-4.5-1.4-8-5-8-10v-6l8-3z" fill={color} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="m8.5 12 2.5 2.5 4.5-5" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

export function UserIcon({ size = 24, color = '#7BC62D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={4.5} fill={color} stroke={OUT} strokeWidth={1.5} />
      <Path d="M3.5 21a8.5 8.5 0 0 1 17 0z" fill={color} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
}

export function BookIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 5.5C6 4 9 4 12 6c3-2 6-2 9-.5V19c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5V5.5z" fill={color} />
      <Path d="M12 6v13.5" stroke="rgba(0,0,0,0.25)" strokeWidth={1.6} />
    </Svg>
  );
}

export function WheelIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={3} fill="none" />
      <Circle cx={12} cy={12} r={2.4} fill={color} />
      <Path d="M12 3v6.5M4.5 16.5l5.4-3.3M19.5 16.5l-5.4-3.3" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}

export function WrenchIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M15.5 3a5 5 0 0 0-4.7 6.6L3.6 16.8a2 2 0 0 0 2.8 2.8l7.2-7.2A5 5 0 0 0 20.4 8l-3 3-2.6-.8L14 7.6l3-3c-.5-.4-1-.6-1.5-.6z"
        fill={color}
      />
    </Svg>
  );
}

export function HammerIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 6.5 9 3l5 2.5-1.5 2L15 10l-1.8 1.8-2.6-2.5-1.8 1.4z" fill={color} />
      <Path d="m11.5 11 8.5 8.5" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
    </Svg>
  );
}

export function GrillIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 9h18a9 9 0 0 1-18 0z" fill={color} />
      <Path d="M8 17l-2 5M16 17l2 5" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M8 3c1 1.5-1 2 0 3.5M12 2c1 1.5-1 2.5 0 4M16 3c1 1.5-1 2 0 3.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export function KnotIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M3 18c4 0 5-3 5-6s2-6 5-6 4 2 4 4-2 4-5 4-4-2-4-4M12 14c2 2 4 4 9 4"
        stroke={color}
        strokeWidth={2.8}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function PlayIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M8 5v14l11-7z" fill={color} />
    </Svg>
  );
}

export function GamepadIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 7h10a5 5 0 0 1 4.6 7l-1 2.4a2.5 2.5 0 0 1-4 .8L15 15.5H9l-1.6 1.7a2.5 2.5 0 0 1-4-.8l-1-2.4A5 5 0 0 1 7 7z" fill={color} />
      <G fill="rgba(0,0,0,0.35)">
        <Rect x={6} y={10.3} width={4.4} height={1.6} rx={0.6} />
        <Rect x={7.4} y={8.9} width={1.6} height={4.4} rx={0.6} />
        <Circle cx={16} cy={10} r={1.1} />
        <Circle cx={17.6} cy={12.2} r={1.1} />
      </G>
    </Svg>
  );
}

export function CrossIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill={color} />
    </Svg>
  );
}

export function HouseIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3 2.5 11h2.5v9.5h5v-6h4v6h5V11h2.5z" fill={color} />
    </Svg>
  );
}

export function KnifeIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M21 3c-3 0-9 5-12.5 9.5l3 3C16 12 21 6 21 3z" fill={color} />
      <Path d="m9.5 14.5-6 6" stroke={color} strokeWidth={3.4} strokeLinecap="round" />
    </Svg>
  );
}

export function CompassIcon({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2.6} fill="none" />
      <Path d="M12 5.5 14.5 12h-5z" fill={color} />
      <Path d="M12 18.5 9.5 12h5z" fill={color} opacity={0.5} />
    </Svg>
  );
}

export function CraftIcon({ moduleId, ...props }: IconProps & { moduleId: string }) {
  switch (moduleId) {
    case 'manual-driving':
      return <WheelIcon {...props} />;
    case 'car-care':
      return <WrenchIcon {...props} />;
    case 'tools-diy':
      return <HammerIcon {...props} />;
    case 'grill':
      return <GrillIcon {...props} />;
    case 'knots-camping':
      return <KnotIcon {...props} />;
    case 'first-aid':
      return <CrossIcon {...props} />;
    case 'home-fixes':
      return <HouseIcon {...props} />;
    case 'kitchen':
      return <KnifeIcon {...props} />;
    case 'navigation':
      return <CompassIcon {...props} />;
    default:
      return <StarIcon {...props} />;
  }
}

export function craftIcon(moduleId: string) {
  switch (moduleId) {
    case 'manual-driving':
      return WheelIcon;
    case 'car-care':
      return WrenchIcon;
    case 'tools-diy':
      return HammerIcon;
    case 'grill':
      return GrillIcon;
    case 'knots-camping':
      return KnotIcon;
    case 'first-aid':
      return CrossIcon;
    case 'home-fixes':
      return HouseIcon;
    case 'kitchen':
      return KnifeIcon;
    case 'navigation':
      return CompassIcon;
    default:
      return StarIcon;
  }
}
