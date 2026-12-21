import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '@/constants/lifeosTheme';
import { useAuth } from '@/context/AuthContext';

export default function PrijavaScreen() {
  const { login, register, continueAsGuest } = useAuth();
  const [jeRegistracija, setJeRegistracija] = useState(false);
  const [ime, setIme] = useState('');
  const [email, setEmail] = useState('');
  const [geslo, setGeslo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !geslo) {
      setError('Vnesi e-poštni naslov in geslo.');
      return;
    }
    if (jeRegistracija && !ime.trim()) {
      setError('Vnesi svoje ime.');
      return;
    }

    try {
      setSubmitting(true);
      if (jeRegistracija) {
        await register(ime, email, geslo);
      } else {
        await login(email, geslo);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Prišlo je do napake.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async () => {
    try {
      setSubmitting(true);
      setError(null);
      await continueAsGuest();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lokalni vstop ni uspel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.content}>
          <Text style={styles.title}>LifeOS</Text>
          <Text style={styles.subtitle}>
            {jeRegistracija ? 'Ustvari lokalni račun' : 'Prijava v tvoj račun'}
          </Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {jeRegistracija && (
            <TextInput
              style={styles.input}
              placeholder="Ime"
              placeholderTextColor={LifeOSColors.textMuted}
              value={ime}
              onChangeText={setIme}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="E-pošta"
            placeholderTextColor={LifeOSColors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Geslo"
            placeholderTextColor={LifeOSColors.textMuted}
            secureTextEntry
            value={geslo}
            onChangeText={setGeslo}
          />

          <Pressable
            style={[styles.submitButton, submitting && styles.disabled]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={LifeOSColors.accentText} />
            ) : (
              <Text style={styles.submitText}>
                {jeRegistracija ? 'Registriraj se' : 'Prijavi se'}
              </Text>
            )}
          </Pressable>

          <Pressable
            style={styles.guestButton}
            onPress={handleGuest}
            disabled={submitting}
          >
            <Text style={styles.guestText}>Nadaljuj kot lokalni uporabnik</Text>
          </Pressable>

          <Pressable
            style={styles.switchButton}
            onPress={() => {
              setJeRegistracija(!jeRegistracija);
              setError(null);
            }}
          >
            <Text style={styles.switchText}>
              {jeRegistracija
                ? 'Že imaš račun? Prijavi se'
                : 'Še nimaš računa? Registriraj se'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LifeOSColors.background,
  },
  flex: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: LifeOSSpacing.xxl,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: LifeOSColors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: LifeOSColors.textSecondary,
    marginTop: 4,
    marginBottom: LifeOSSpacing.xxl,
  },
  errorBox: {
    padding: LifeOSSpacing.md,
    backgroundColor: LifeOSColors.surfaceElevated,
    borderLeftWidth: 3,
    borderLeftColor: LifeOSColors.accent,
    borderRadius: LifeOSRadius.sm,
    marginBottom: LifeOSSpacing.md,
  },
  errorText: {
    color: LifeOSColors.textPrimary,
    fontSize: 13,
  },
  input: {
    backgroundColor: LifeOSColors.surface,
    color: LifeOSColors.textPrimary,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: LifeOSSpacing.md,
  },
  submitButton: {
    backgroundColor: LifeOSColors.accent,
    borderRadius: LifeOSRadius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: LifeOSSpacing.xs,
  },
  disabled: {
    opacity: 0.6,
  },
  submitText: {
    color: LifeOSColors.accentText,
    fontWeight: '600',
    fontSize: 15,
  },
  guestButton: {
    borderWidth: 1,
    borderColor: LifeOSColors.borderStrong,
    backgroundColor: LifeOSColors.surface,
    borderRadius: LifeOSRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: LifeOSSpacing.md,
  },
  guestText: {
    color: LifeOSColors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  switchButton: {
    marginTop: 18,
    alignItems: 'center',
  },
  switchText: {
    color: LifeOSColors.textSecondary,
    fontSize: 13,
  },
});
