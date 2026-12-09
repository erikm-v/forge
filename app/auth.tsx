import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { CloseIcon } from '@/src/components/Icons';
import { Mascot } from '@/src/components/Mascot';
import { isSupabaseConfigured } from '@/src/lib/supabase/client';
import { signIn, signOut, signUp } from '@/src/lib/supabase/sync';
import { useProgressStore } from '@/src/store/progressStore';
import { colors, fonts } from '@/src/theme';

export default function AuthScreen() {
  const isGuest = useProgressStore((s) => s.isGuest);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (mode: 'in' | 'up') => {
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'in') await signIn(email.trim(), password);
      else await signUp(email.trim(), password);
      setMessage(mode === 'in' ? 'Signed in. Progress synced.' : 'Account created. Check your email if confirmation is on.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Auth failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.close}>
        <CloseIcon size={28} />
      </Pressable>
      <Mascot size={120} mood="happy" />
      <Text style={styles.title}>Save your progress</Text>
      <Text style={styles.sub}>Guest play works offline. Sign in to back up XP, streaks and patches to the cloud.</Text>

      {!isSupabaseConfigured && (
        <View style={styles.warn}>
          <Text style={styles.warnText}>
            Supabase isn’t configured. Copy .env.example to .env, add your project URL and anon key, then run supabase/migrations/001_forge_schema.sql.
          </Text>
        </View>
      )}

      <View style={styles.form}>
        <TextInput
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.textMute}
        />
        <TextInput secureTextEntry value={password} onChangeText={setPassword} style={styles.input} placeholder="Password" placeholderTextColor={colors.textMute} />
        <ChunkyButton label="Sign in" variant="blue" size="lg" disabled={busy || !email || !password} onPress={() => run('in')} />
        <ChunkyButton label="Create account" variant="ghost" disabled={busy || !email || !password} onPress={() => run('up')} />
        {!isGuest && (
          <ChunkyButton
            label="Sign out"
            variant="red"
            onPress={async () => {
              await signOut();
              setMessage('Signed out. Local progress kept on this device.');
            }}
          />
        )}
        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { width: '100%', maxWidth: 460, alignSelf: 'center', padding: 24, paddingTop: 48, alignItems: 'center' },
  close: { position: 'absolute', top: 16, left: 16, padding: 8 },
  title: { fontFamily: fonts.brand, fontSize: 28, color: colors.text, marginTop: 12, textAlign: 'center' },
  sub: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, textAlign: 'center', marginTop: 8, lineHeight: 21 },
  warn: { marginTop: 18, borderRadius: 14, borderWidth: 2, borderColor: colors.goldShadow, backgroundColor: '#2A2410', padding: 14, alignSelf: 'stretch' },
  warnText: { fontFamily: fonts.medium, fontSize: 13, color: colors.gold, lineHeight: 19 },
  form: { alignSelf: 'stretch', gap: 12, marginTop: 22 },
  input: {
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  message: { fontFamily: fonts.bold, color: colors.green, textAlign: 'center', marginTop: 6 },
});
