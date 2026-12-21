import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '@/components/lifeos/ErrorBanner';
import { SectionCard } from '@/components/lifeos/SectionCard';
import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '@/constants/lifeosTheme';
import { useAuth } from '@/context/AuthContext';
import { getNavadeWithStatus } from '@/db/navadeRepository';
import { getOpravilaByUser } from '@/db/opravilaRepository';
import { NavadaZStatusom, Opravilo } from '@/types/models';
import { toIsoDate } from '@/utils/dateUtils';
import { izracunajNapredek } from '@/utils/progressUtils';

function ProgressBar({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.barRow}>
      <View style={styles.barHeader}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barValue}>{value}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.min(100, Math.max(0, value))}%` }]} />
      </View>
    </View>
  );
}

export default function NapredekScreen() {
  const { user } = useAuth();
  const [opravila, setOpravila] = useState<Opravilo[]>([]);
  const [navade, setNavade] = useState<NavadaZStatusom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = toIsoDate();

  const naloziPodatke = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      const [tasks, habits] = await Promise.all([
        getOpravilaByUser(user.id),
        getNavadeWithStatus(user.id, today),
      ]);
      setOpravila(tasks);
      setNavade(habits);
    } catch {
      setError('Napaka pri izračunu osebnega napredka.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, today]);

  useFocusEffect(
    useCallback(() => {
      naloziPodatke();
    }, [naloziPodatke])
  );

  const napredek = useMemo(
    () => izracunajNapredek(opravila, navade, today),
    [opravila, navade, today]
  );

  const opomniki = useMemo(
    () =>
      opravila
        .filter((o) => o.dokoncano === 0 && Boolean(o.opomnik))
        .sort((a, b) => (a.opomnik ?? '').localeCompare(b.opomnik ?? '')),
    [opravila]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Napredek</Text>
        <Text style={styles.subtitle}>My Career osnova · {napredek.stopnja}</Text>
      </View>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={naloziPodatke}
          onDismiss={() => setError(null)}
        />
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={LifeOSColors.textPrimary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                naloziPodatke();
              }}
              tintColor={LifeOSColors.textPrimary}
            />
          }
        >
          <SectionCard style={styles.ovrCard}>
            <Text style={styles.ovrCaption}>OCENA OVR</Text>
            <Text style={styles.ovrValue}>{napredek.ovr}</Text>
            <Text style={styles.ovrRank}>{napredek.stopnja}</Text>
          </SectionCard>

          <SectionCard
            title="Atributi"
            subtitle="Izračunano iz opravljenih opravil in navad"
          >
            <ProgressBar label="Disciplina" value={napredek.atributi.disciplina} />
            <ProgressBar label="Doslednost" value={napredek.atributi.doslednost} />
            <ProgressBar label="Fokus" value={napredek.atributi.fokus} />
          </SectionCard>

          <View style={styles.statGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{napredek.delezOpravil}%</Text>
              <Text style={styles.statLabel}>
                Opravila ({napredek.stDokoncanihOpravil}/{napredek.stOpravil})
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{napredek.delezNavadDanes}%</Text>
              <Text style={styles.statLabel}>
                Navade danes ({napredek.stOpravljenihNavadDanes}/{napredek.stNavad})
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{napredek.najdaljseZaporedje}</Text>
              <Text style={styles.statLabel}>Najdaljše zaporedje</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{napredek.stZamujenih}</Text>
              <Text style={styles.statLabel}>Zamujenih rokov</Text>
            </View>
          </View>

          <SectionCard
            title="Aktivni opomniki"
            subtitle={`${opomniki.length} opravil z nastavljenim opomnikom`}
          >
            {opomniki.length === 0 ? (
              <Text style={styles.emptyText}>Ni aktivnih opomnikov.</Text>
            ) : (
              opomniki.map((o) => (
                <View key={o.id} style={styles.reminderRow}>
                  <Text style={styles.reminderTitle} numberOfLines={1}>
                    {o.naslov}
                  </Text>
                  <Text style={styles.reminderTime}>{o.opomnik}</Text>
                </View>
              ))
            )}
          </SectionCard>
        </ScrollView>
      )}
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: LifeOSSpacing.xl,
    paddingBottom: 32,
  },
  ovrCard: {
    alignItems: 'center',
    paddingVertical: LifeOSSpacing.xxl,
  },
  ovrCaption: {
    color: LifeOSColors.textMuted,
    fontSize: 12,
    letterSpacing: 1.5,
    fontWeight: '600',
  },
  ovrValue: {
    color: LifeOSColors.textPrimary,
    fontSize: 64,
    fontWeight: '700',
    lineHeight: 72,
    marginTop: 4,
  },
  ovrRank: {
    color: LifeOSColors.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
  barRow: {
    marginBottom: LifeOSSpacing.md,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  barLabel: {
    color: LifeOSColors.textSecondary,
    fontSize: 13,
  },
  barValue: {
    color: LifeOSColors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  barTrack: {
    height: 8,
    backgroundColor: LifeOSColors.background,
    borderRadius: LifeOSRadius.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: LifeOSColors.border,
  },
  barFill: {
    height: '100%',
    backgroundColor: LifeOSColors.accent,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: LifeOSSpacing.sm,
    marginBottom: LifeOSSpacing.md,
  },
  statBox: {
    width: '48.5%',
    backgroundColor: LifeOSColors.surface,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.lg,
    padding: LifeOSSpacing.lg,
  },
  statNum: {
    color: LifeOSColors.textPrimary,
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    color: LifeOSColors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  emptyText: {
    color: LifeOSColors.textMuted,
    fontSize: 13,
  },
  reminderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: LifeOSColors.border,
  },
  reminderTitle: {
    color: LifeOSColors.textPrimary,
    fontSize: 14,
    flex: 1,
    marginRight: LifeOSSpacing.sm,
  },
  reminderTime: {
    color: LifeOSColors.textSecondary,
    fontSize: 12,
  },
});
