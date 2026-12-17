import { Text } from 'react-native';
import { GameRoot } from '../shared/GameShell';
import type { GameResult } from '../types';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

/** STUB: replaced by the real game. */
export function TourniquetGame({ title, onComplete }: Props) {
  return (
    <GameRoot>
      <Text style={{ color: '#fff' }} onPress={() => onComplete({ score: 100, stars: 3 })}>
        {title}
      </Text>
    </GameRoot>
  );
}
