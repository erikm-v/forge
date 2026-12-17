import { useRef } from 'react';
import Svg, { G, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { CHEST, STAND, HIP } from './cprSim';
import { FloorBody, HandsTop, StandScene, InfantArm, InfantBg, T } from './art';

/** Brief-card loop. 'cpr': hands pumping at ~110/min with a 30:2 counter. 'choke': back blows then thrusts. 'infant': baby on the forearm. */
export function CprDemo({ mode, width = 300, height = 200 }: { mode: 'cpr' | 'choke' | 'infant'; width?: number; height?: number }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  if (mode === 'cpr') {
    const beat = (t * 110) / 60;
    const ph = beat % 1;
    const depth = ph < 0.5 ? Math.sin((ph / 0.5) * Math.PI) * 5.5 : 0;
    const n = (Math.floor(beat) % 30) + 1;
    return (
      <Svg width={width} height={height} viewBox="0 0 300 200">
        <Rect x={0} y={0} width={300} height={200} fill="#2E3640" />
        <G transform="translate(-50 -150)">
          <FloorBody scale={0.95} shirt={0} wet={0} rise={0} depth={depth} tilt={0} guides pale={0.3} />
          <HandsTop x={CHEST.x} y={CHEST.y} depth={depth} />
        </G>
        <Rect x={196} y={20} width={96} height={160} rx={10} fill="rgba(12,16,20,0.85)" />
        <T x={244} y={46} text="100-120" size={16} color={colors.green} />
        <T x={244} y={62} text="per minute" size={11} color={colors.textDim} />
        <T x={244} y={96} text="5-6 cm" size={16} color={colors.gold} />
        <T x={244} y={112} text="2-2.4 in" size={11} color={colors.textDim} />
        <T x={244} y={150} text={`${n} / 30`} size={18} color={colors.text} />
        <T x={244} y={168} text="then 2 breaths" size={11} color={colors.textDim} />
      </Svg>
    );
  }
  if (mode === 'choke') {
    const c = t % 6;
    const blows = c < 3;
    const k = blows ? (c % 0.6) / 0.6 : ((c - 3) % 0.6) / 0.6;
    const hitK = k < 0.3 ? 1 - k / 0.3 : 0;
    const fist = { x: 242 + 4, y: 338 + 6 };
    return (
      <Svg width={width} height={height} viewBox="0 0 300 200">
        <G transform="translate(-60 -110) scale(0.62)">
          <StandScene
            lean={blows ? 32 : 10}
            lowerK={0}
            coughing={false}
            t={t}
            blue={0.2}
            pregnant={false}
            fist={blows ? null : fist}
            heldFist={null}
            hit={{ k: hitK, at: rot(STAND.blades, 32), fist: !blows }}
            objFly={0}
            cleared={false}
            guides
          />
        </G>
        <Rect x={186} y={30} width={108} height={130} rx={10} fill="rgba(12,16,20,0.85)" />
        <T x={240} y={58} text="5 back" size={15} color={blows ? colors.gold : colors.textDim} />
        <T x={240} y={76} text="blows" size={15} color={blows ? colors.gold : colors.textDim} />
        <T x={240} y={100} text="then" size={11} color={colors.textDim} />
        <T x={240} y={124} text="5 abdominal" size={14} color={!blows ? colors.gold : colors.textDim} />
        <T x={240} y={142} text="thrusts" size={14} color={!blows ? colors.gold : colors.textDim} />
      </Svg>
    );
  }
  const c = t % 6;
  const slaps = c < 3;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 200">
      <G transform="translate(-10 -210) scale(0.78)">
        <InfantBg />
        <InfantArm angle={24} babyOn faceDown={slaps} depth={slaps ? 0 : Math.max(0, Math.sin(((c - 3) % 1) * Math.PI * 2)) * 4} blue={0.2} mouthObj={false} cry={false} guides fingers />
      </G>
      <T x={150} y={190} text={slaps ? '5 back slaps, head down' : '5 chest thrusts, about 4 cm'} size={14} color={colors.gold} />
    </Svg>
  );
}

function rot(p: { x: number; y: number }, lean: number) {
  const a = (lean * Math.PI) / 180;
  const dx = p.x - HIP.x;
  const dy = p.y - HIP.y;
  return { x: HIP.x + dx * Math.cos(a) - dy * Math.sin(a), y: HIP.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
