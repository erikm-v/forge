import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { Mascot } from '@/src/components/Mascot';
import { colors, fonts } from '@/src/theme';

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Mascot size={120} mood="worried" />
      <Text style={styles.title}>Wrong turn.</Text>
      <Text style={styles.body}>That screen doesn’t exist.</Text>
      <ChunkyButton label="Back to the path" onPress={() => router.replace('/')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: colors.bg },
  title: { fontFamily: fonts.brand, fontSize: 30, color: colors.text },
  body: { fontFamily: fonts.medium, fontSize: 16, color: colors.textDim, marginBottom: 8 },
});
