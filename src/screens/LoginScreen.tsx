import React, { useState } from 'react';
import {
  ImageBackground,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { colors, logo, spacing, takimFoto } from '../theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    if (!username.trim() || !password) {
      setError('Kullanıcı adı ve şifre boş olamaz.');
      return;
    }
    setBusy(true);
    const ok = await login(username, password);
    setBusy(false);
    setError(ok ? '' : 'Kullanıcı adı ya da şifre yanlış.');
  }

  return (
    <ImageBackground source={takimFoto} style={styles.bg} resizeMode="cover">
      {/* Fotoğrafın üstüne koyu katman: yazılar okunsun diye */}
      <View style={styles.katman} />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>HALCYONS</Text>
        <Text style={styles.subtitle}>Oyuncu Rating & Takım Takvimi</Text>
        <View style={styles.cizgi} />

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Kullanıcı adı"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />
          <TextInput
            style={styles.input}
            placeholder="Şifre"
            placeholderTextColor={colors.muted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={onSubmit}
          />
          {error !== '' && <Text style={styles.error}>{error}</Text>}
          <Pressable style={[styles.button, busy && { opacity: 0.6 }]} onPress={onSubmit} disabled={busy}>
            <Text style={styles.buttonText}>GİRİŞ YAP</Text>
          </Pressable>
        </View>

        <Text style={styles.hint}>Demo: kocoff / kocdef / yunus  ·  şifre: 1234</Text>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.bg },
  katman: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,11,12,0.82)' },
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  logo: { width: 150, height: 110, alignSelf: 'center' },
  title: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 6,
    marginTop: spacing.sm,
  },
  subtitle: { color: colors.primary, fontSize: 14, textAlign: 'center', marginTop: spacing.xs, fontWeight: '600' },
  cizgi: {
    height: 3,
    width: 60,
    backgroundColor: colors.accent,
    alignSelf: 'center',
    borderRadius: 2,
    marginVertical: spacing.lg,
  },
  form: { gap: spacing.md },
  input: {
    backgroundColor: 'rgba(22,22,25,0.9)',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  error: { color: colors.danger, fontSize: 14 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  buttonText: { color: colors.primaryText, fontSize: 15, fontWeight: '800', letterSpacing: 2 },
  hint: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: spacing.lg * 2 },
});
