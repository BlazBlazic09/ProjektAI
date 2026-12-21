import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '@/components/lifeos/ErrorBanner';
import { SectionCard } from '@/components/lifeos/SectionCard';
import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '@/constants/lifeosTheme';
import { useAuth } from '@/context/AuthContext';
import { deleteExpiredCache, getCacheStats } from '@/db/apiCacheRepository';
import { getOpravilaByUser } from '@/db/opravilaRepository';
import { askLifeOsAssistant } from '@/services/openAiService';
import { fetchProductByBarcode } from '@/services/openFoodFactsService';
import { ApiRezultat, PrehranskiIzdelek } from '@/types/models';

export default function ProfilScreen() {
  const { user, logout } = useAuth();
  const [cacheStats, setCacheStats] = useState({ vseh: 0, veljavnih: 0 });
  const [barcode, setBarcode] = useState('3017620422003');
  const [productResult, setProductResult] = useState<ApiRezultat<PrehranskiIzdelek> | null>(
    null
  );
  const [productError, setProductError] = useState<string | null>(null);
  const [productLoading, setProductLoading] = useState(false);

  const [aiQuestion, setAiQuestion] = useState('Kako naj si danes razporedim opravila?');
  const [aiResult, setAiResult] = useState<ApiRezultat<string> | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const naloziCacheStats = useCallback(async () => {
    try {
      const stats = await getCacheStats();
      setCacheStats(stats);
    } catch {
      // Tiho prezremo, če tabela še ni pripravljena
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      naloziCacheStats();
    }, [naloziCacheStats])
  );

  const handleClearExpired = async () => {
    await deleteExpiredCache();
    await naloziCacheStats();
  };

  const handleLookupFood = async () => {
    setProductLoading(true);
    setProductError(null);
    try {
      const res = await fetchProductByBarcode(barcode);
      setProductResult(res);
      await naloziCacheStats();
    } catch (e) {
      setProductError(e instanceof Error ? e.message : 'Napaka pri iskanju živila.');
    } finally {
      setProductLoading(false);
    }
  };

  const handleAskAi = async () => {
    if (!user) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const tasks = await getOpravilaByUser(user.id);
      const res = await askLifeOsAssistant(aiQuestion, tasks);
      setAiResult(res);
      await naloziCacheStats();
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Napaka pri klicu AI asistenta.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Profil</Text>
        <Text style={styles.subtitle}>Račun, predpomnilnik in API pripravljenost</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SectionCard title={user?.ime ?? 'Uporabnik'} subtitle={user?.email ?? ''}>
          <Pressable style={styles.secondaryBtn} onPress={logout}>
            <Text style={styles.secondaryBtnText}>Odjava / Zamenjaj račun</Text>
          </Pressable>
        </SectionCard>

        <SectionCard
          title="Predpomnilnik API-jev (SQLite)"
          subtitle={`Veljavnih zapisov: ${cacheStats.veljavnih} · Skupaj: ${cacheStats.vseh}`}
        >
          <Pressable style={styles.secondaryBtn} onPress={handleClearExpired}>
            <Text style={styles.secondaryBtnText}>Počisti potekle zapise</Text>
          </Pressable>
        </SectionCard>

        <SectionCard
          title="Open Food Facts API"
          subtitle="Preizkus poizvedbe po črtni kodi s predpomnjenjem"
        >
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              placeholder="Črtna koda (8–14 števk)"
              placeholderTextColor={LifeOSColors.textMuted}
              keyboardType="number-pad"
              value={barcode}
              onChangeText={setBarcode}
            />
            <Pressable
              style={styles.primaryBtn}
              onPress={handleLookupFood}
              disabled={productLoading}
            >
              {productLoading ? (
                <ActivityIndicator size="small" color={LifeOSColors.accentText} />
              ) : (
                <Text style={styles.primaryBtnText}>Poišči</Text>
              )}
            </Pressable>
          </View>

          {productError && (
            <View style={styles.inlineErrorWrap}>
              <ErrorBanner
                message={productError}
                onRetry={handleLookupFood}
                onDismiss={() => setProductError(null)}
              />
            </View>
          )}

          {productResult && (
            <View style={styles.resultBox}>
              <Text style={styles.resultTitle}>{productResult.podatki.ime}</Text>
              {productResult.podatki.znamka && (
                <Text style={styles.resultMeta}>{productResult.podatki.znamka}</Text>
              )}
              <Text style={styles.resultMeta}>
                Energija: {productResult.podatki.kcalNa100g ?? '—'} kcal / 100g
              </Text>
              <Text style={styles.resultMeta}>
                B: {productResult.podatki.beljakovineNa100g ?? '—'} g · OH:{' '}
                {productResult.podatki.ogljikoviHidratiNa100g ?? '—'} g · M:{' '}
                {productResult.podatki.mascobeNa100g ?? '—'} g
              </Text>
              <Text style={styles.cacheTag}>
                {productResult.izPredpomnilnika
                  ? productResult.zastarelo
                    ? 'Vir: shranjeno (offline)'
                    : 'Vir: SQLite predpomnilnik'
                  : 'Vir: Open Food Facts API'}
              </Text>
              {productResult.opozorilo && (
                <Text style={styles.warningText}>{productResult.opozorilo}</Text>
              )}
            </View>
          )}
        </SectionCard>

        <SectionCard
          title="AI asistent (OpenAI /v1/responses)"
          subtitle="Uporablja EXPO_PUBLIC_OPENAI_API_KEY in SQLite predpomnilnik"
        >
          <TextInput
            style={[styles.input, styles.aiInput]}
            placeholder="Vprašanje za AI..."
            placeholderTextColor={LifeOSColors.textMuted}
            value={aiQuestion}
            onChangeText={setAiQuestion}
            multiline
          />
          <Pressable
            style={[styles.primaryBtn, styles.fullBtn]}
            onPress={handleAskAi}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <ActivityIndicator size="small" color={LifeOSColors.accentText} />
            ) : (
              <Text style={styles.primaryBtnText}>Pošlji vprašanje</Text>
            )}
          </Pressable>

          {aiError && (
            <View style={styles.inlineErrorWrap}>
              <ErrorBanner
                message={aiError}
                onRetry={handleAskAi}
                onDismiss={() => setAiError(null)}
              />
            </View>
          )}

          {aiResult && (
            <View style={styles.resultBox}>
              <Text style={styles.resultMeta}>{aiResult.podatki}</Text>
              <Text style={styles.cacheTag}>
                {aiResult.izPredpomnilnika ? 'Vir: SQLite predpomnilnik' : 'Vir: OpenAI API'}
              </Text>
            </View>
          )}
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LifeOSColors.background,
  },
  header: {
    paddingHorizontal: LifeOSSpacing.xl,
    paddingTop: LifeOSSpacing.lg,
    paddingBottom: LifeOSSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: LifeOSColors.border,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: LifeOSColors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: LifeOSColors.textSecondary,
    marginTop: 2,
  },
  content: {
    padding: LifeOSSpacing.xl,
    paddingBottom: 32,
  },
  row: {
    flexDirection: 'row',
    gap: LifeOSSpacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: LifeOSColors.background,
    color: LifeOSColors.textPrimary,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  aiInput: {
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: LifeOSSpacing.sm,
  },
  primaryBtn: {
    backgroundColor: LifeOSColors.accent,
    borderRadius: LifeOSRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullBtn: {
    width: '100%',
  },
  primaryBtnText: {
    color: LifeOSColors.accentText,
    fontSize: 13,
    fontWeight: '600',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: LifeOSColors.borderStrong,
    backgroundColor: LifeOSColors.surfaceElevated,
    borderRadius: LifeOSRadius.md,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: LifeOSSpacing.sm,
  },
  secondaryBtnText: {
    color: LifeOSColors.textPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
  inlineErrorWrap: {
    marginHorizontal: -LifeOSSpacing.xl,
  },
  resultBox: {
    marginTop: LifeOSSpacing.md,
    padding: LifeOSSpacing.md,
    backgroundColor: LifeOSColors.background,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.md,
  },
  resultTitle: {
    color: LifeOSColors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  resultMeta: {
    color: LifeOSColors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  cacheTag: {
    color: LifeOSColors.textMuted,
    fontSize: 11,
    marginTop: 8,
  },
  warningText: {
    color: LifeOSColors.textPrimary,
    fontSize: 12,
    marginTop: 4,
  },
});
