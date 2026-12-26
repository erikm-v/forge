import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { CloseIcon } from '@/src/components/Icons';
import { ForgeLogo } from '@/src/components/ForgeLogo';
import { isSupabaseConfigured } from '@/src/lib/supabase/client';
import { deleteAccount, signInWithProvider, signOut, type Provider } from '@/src/lib/supabase/sync';
import { useProgressStore } from '@/src/store/progressStore';
import { colors, fonts } from '@/src/theme';

export default function AuthScreen() {
  const isGuest = useProgressStore((s) => s.isGuest);
  const [message, setMessage] = useState('');
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const say = (m: string, isBad = false) => {
    setMessage(m);
    setBad(isBad);
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const go = async (p: Provider) => {
    setBusy(true);
    say('');
    let leaving = false;
    try {
      const r = await signInWithProvider(p);
      if (!r.ok) say(r.reason ?? 'Sign-in failed', true);
      else if (Platform.OS === 'web') {
        // The browser is about to leave for Google/Apple; keep this screen up until it does.
        say(`Taking you to ${p === 'google' ? 'Google' : 'Apple'}…`);
        leaving = true;
      } else close();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Sign-in failed', true);
    } finally {
      if (!leaving) setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.close}>
        <CloseIcon size={28} />
      </Pressable>
      <ForgeLogo size={150} />
      <Text style={styles.title}>{isGuest ? 'Save your progress' : 'Your account'}</Text>
      <Text style={styles.sub}>
        {isGuest
          ? 'Guest play works offline. Sign in to back up your XP, streak and rank and keep them on every device.'
          : 'You are signed in. Progress backs up automatically.'}
      </Text>

      {!isSupabaseConfigured && (
        <View style={styles.warn}>
          <Text style={styles.warnText}>Cloud sign-in isn’t switched on in this build yet. You can keep playing as a guest.</Text>
        </View>
      )}

      <View style={styles.form}>
        {isGuest ? (
          <>
            <ChunkyButton label="Continue with Google" variant="blue" size="lg" disabled={busy || !isSupabaseConfigured} onPress={() => go('google')} />
            <ChunkyButton label="Continue with Apple" variant="ghost" size="lg" disabled={busy || !isSupabaseConfigured} onPress={() => go('apple')} />
            <Text style={styles.fine}>Your email is only used to sign you in. See our privacy policy at apps.ikkyu.app/forge/privacy.</Text>
          </>
        ) : (
          <>
            <ChunkyButton
              label="Sign out"
              variant="ghost"
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                await signOut();
                setBusy(false);
                say('Signed out. Your progress is safe in your account.');
              }}
            />
            {!confirmDelete ? (
              <ChunkyButton label="Delete my account" variant="red" disabled={busy} onPress={() => setConfirmDelete(true)} />
            ) : (
              <View style={styles.warn}>
                <Text style={styles.warnText}>This permanently deletes your account and all cloud progress. It can’t be undone.</Text>
                <View style={{ gap: 10, marginTop: 12 }}>
                  <ChunkyButton
                    label="Yes, delete everything"
                    variant="red"
                    disabled={busy}
                    onPress={async () => {
                      setBusy(true);
                      const r = await deleteAccount();
                      setBusy(false);
                      setConfirmDelete(false);
                      if (r.ok) say('Account deleted.');
                      else say(r.reason ?? 'Could not delete the account', true);
                    }}
                  />
                  <ChunkyButton label="Cancel" variant="ghost" onPress={() => setConfirmDelete(false)} />
                </View>
              </View>
            )}
          </>
        )}
        {!!message && <Text style={[styles.message, bad && { color: colors.red }]}>{message}</Text>}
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
  fine: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMute, textAlign: 'center' },
  message: { fontFamily: fonts.bold, color: colors.green, textAlign: 'center', marginTop: 6 },
});
