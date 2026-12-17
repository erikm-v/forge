import { useRef } from 'react';
import Svg, { G, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { GEO } from './splintSim';
import { Board, CollarScene, EnvOutside, LimbBg, Limb, LyingPatient, PadUnder, SittingPatient, T, Tie, WrapArt } from './art';

/** Brief-card loop: splint (pad, long board, ties above and below), RICE wrap, or heat / cold care. */
export function SplintDemo({ mode, width = 300, height = 200 }: { mode: 'splint' | 'rice' | 'sling' | 'heat' | 'cold'; width?: number; height?: number }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = t % 6;
  if (mode === 'sling') {
    const lift = Math.min(1, Math.max(0, (c - 2) / 1.2));
    return (
      <Svg width={width} height={height} viewBox="0 0 300 200">
        <G transform="translate(60 -50) scale(0.46)">
          <CollarScene hand={{ x: 176, y: 400 - lift * 50 }} slung={c > 1.2} bound={c > 4} pale={0} />
        </G>
        <Rect x={0} y={168} width={300} height={32} fill="rgba(12,16,20,0.85)" />
        <T x={150} y={189} text={c < 4 ? 'Sling it, wrist above the elbow' : 'A wide band holds it to the chest'} size={13} color={colors.gold} />
      </Svg>
    );
  }
  if (mode === 'splint' || mode === 'rice') {
    const g = mode === 'rice' ? GEO.leg : GEO.forearm;
    return (
      <Svg width={width} height={height} viewBox="0 0 300 200">
        <G transform="translate(-28 -150) scale(0.86)">
          <LimbBg leg={mode === 'rice'} />
          {mode === 'splint' && c > 1 && <PadUnder g={g} />}
          <Limb g={g} leg={mode === 'rice'} pale={0} swell={0.4} open={false} covered={false} ankleSprain={mode === 'rice'} nailWhite={0} t={t} />
          {mode === 'splint' && c > 2 && <Board x0={g.prox - 20} x1={g.prox - 20 + g.boards.long} g={g} active={false} />}
          {mode === 'splint' && c > 3 && <Tie x={g.prox + 30} g={g} tension={0.6} holding={false} />}
          {mode === 'splint' && c > 4 && <Tie x={g.dist - 20} g={g} tension={0.6} holding={false} />}
          {mode === 'rice' && <WrapArt k={Math.min(1, Math.max(0, (c - 1) / 3))} />}
        </G>
        <Rect x={0} y={168} width={300} height={32} fill="rgba(12,16,20,0.85)" />
        <T x={150} y={189} text={mode === 'splint' ? (c < 3 ? 'Pad, then a splint past both joints' : 'Tie above and below, never on it') : 'Wrap from the toes toward the heart'} size={13} color={colors.gold} />
      </Svg>
    );
  }
  const env = mode === 'cold' ? 'hypo' : 'heatEx';
  const inside = c > 2.5;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 200">
      <G transform="translate(-10 -150) scale(0.8)">
        {inside ? (
          <G>
            <Rect x={-100} y={0} width={600} height={600} fill={mode === 'cold' ? '#5A3A20' : '#6A7A5A'} />
            <LyingPatient env={env} gear={[]} foam={mode === 'cold'} bagged={mode === 'cold' && c > 4} hatted={false} packs={[]} wet={mode === 'heat' ? 0.6 : 0} inTub={false} drink={mode === 'heat' && c > 4} temp={mode === 'cold' ? 94.5 : 100.5} t={t} fanOn={mode === 'heat'} />
          </G>
        ) : (
          <G>
            <EnvOutside env={env} t={t} />
            <SittingPatient p={{ x: 300 - c * 40, y: 380 }} env={env} gear={mode === 'cold' ? ['jacket'] : ['hardhat', 'vest']} t={t} held={false} />
          </G>
        )}
      </G>
      <Rect x={0} y={168} width={300} height={32} fill="rgba(12,16,20,0.85)" />
      <T x={150} y={189} text={mode === 'cold' ? 'Shelter, wet off, pad under, core warm' : 'Shade, gear off, lie down, sip, cool'} size={13} color={colors.gold} />
    </Svg>
  );
}
