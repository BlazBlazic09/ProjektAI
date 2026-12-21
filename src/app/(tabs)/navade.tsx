import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '@/components/lifeos/ErrorBanner';
import { HabitFormModal } from '@/components/lifeos/HabitFormModal';
import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '@/constants/lifeosTheme';
import { useAuth } from '@/context/AuthContext';
import {
  createNavada,
  deleteNavada,
  getNavadeWithStatus,
  toggleNavadaDan,
  updateNavada,
} from '@/db/navadeRepository';
import { Navada, NavadaZStatusom } from '@/types/models';
import { getWeekdayShortSi, toIsoDate } from '@/utils/dateUtils';

export default function NavadeScreen() {
  const { user } = useAuth();
  const [navade, setNavade] = useState<NavadaZStatusom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Navada | null>(null);

  const today = toIsoDate();

  const naloziNavade = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      const seznam = await getNavadeWithStatus(user.id, today);
      setNavade(seznam);
    } catch {
      setError('Napaka pri nalaganju navad iz lokalne baze.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, today]);

  useFocusEffect(
    useCallback(() => {
      naloziNavade();
    }, [naloziNavade])
  );

  const handleSaveModal = async (naziv: string, ciljDnevno: number) => {
    if (!user) return;
    if (editingHabit) {
      await updateNavada(editingHabit.id, naziv, ciljDnevno);
    } else {
      await createNavada(user.id, naziv, ciljDnevno);
    }
    await naloziNavade();
  };

  const handleToggleDay = async (navadaId: number, datum: string, nextValue: boolean) => {
    try {
      setError(null);
      await toggleNavadaDan(navadaId, nextValue, datum, today);
      await naloziNavade();
    } catch {
      setError('Statusa navade ni bilo mogoče posodobiti.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteNavada(id);
      await naloziNavade();
    } catch {
      setError('Navade ni bilo mogoče izbrisati.');
    }
  };

  const stOpravljenih = navade.filter((n) => n.opravljeno_danes).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Navade</Text>
          <Text style={styles.subtitle}>
            Danes: {stOpravljenih}/{navade.length} opravljenih
          </Text>
        </View>
        <Pressable
          style={styles.newButton}
          onPress={() => {
            setEditingHabit(null);
            setModalVisible(true);
          }}
        >
          <Ionicons name="add" size={18} color={LifeOSColors.accentText} />
          <Text style={styles.newButtonText}>Nova</Text>
        </Pressable>
      </View>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={naloziNavade}
          onDismiss={() => setError(null)}
        />
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={LifeOSColors.textPrimary} />
        </View>
      ) : (
        <FlatList
          data={navade}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                naloziNavade();
              }}
              tintColor={LifeOSColors.textPrimary}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              Še nimaš dodanih navad. Klikni »Nova« za prvo navado.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Pressable
                  style={styles.mainToggle}
                  onPress={() =>
                    handleToggleDay(item.id, today, !item.opravljeno_danes)
                  }
                >
                  <View
                    style={[
                      styles.checkbox,
                      item.opravljeno_danes && styles.checkboxDone,
                    ]}
                  >
                    {item.opravljeno_danes && (
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={LifeOSColors.accentText}
                      />
                    )}
                  </View>
                  <View style={styles.info}>
                    <Text
                      style={[
                        styles.cardTitle,
                        item.opravljeno_danes && styles.cardTitleDone,
                      ]}
                    >
                      {item.naziv}
                    </Text>
                    <Text style={styles.cardMeta}>
                      Zaporedje: {item.zaporedje} dni · Cilj: {item.cilj_dnevno}x/dan
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  style={styles.iconBtn}
                  onPress={() => {
                    setEditingHabit(item);
                    setModalVisible(true);
                  }}
                >
                  <Ionicons
                    name="create-outline"
                    size={18}
                    color={LifeOSColors.textSecondary}
                  />
                </Pressable>
                <Pressable
                  style={styles.iconBtn}
                  onPress={() => handleDelete(item.id)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={LifeOSColors.textMuted}
                  />
                </Pressable>
              </View>

              <View style={styles.weekRow}>
                {item.zadnjih_7_dni.map((d) => (
                  <Pressable
                    key={d.datum}
                    style={[styles.dayCell, d.opravljeno && styles.dayCellDone]}
                    onPress={() => handleToggleDay(item.id, d.datum, !d.opravljeno)}
                  >
                    <Text
                      style={[
                        styles.dayLabel,
                        d.opravljeno && styles.dayLabelDone,
                      ]}
                    >
                      {getWeekdayShortSi(d.datum).slice(0, 2)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        />
      )}

      <HabitFormModal
        visible={modalVisible}
        initialHabit={editingHabit}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveModal}
      />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: LifeOSColors.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: LifeOSRadius.md,
  },
  newButtonText: {
    color: LifeOSColors.accentText,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    padding: LifeOSSpacing.xl,
    paddingBottom: 32,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: LifeOSColors.textMuted,
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  card: {
    backgroundColor: LifeOSColors.surface,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.lg,
    padding: LifeOSSpacing.md,
    marginBottom: LifeOSSpacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: LifeOSSpacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: LifeOSRadius.sm,
    borderWidth: 1.5,
    borderColor: LifeOSColors.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxDone: {
    backgroundColor: LifeOSColors.accent,
    borderColor: LifeOSColors.accent,
  },
  info: {
    flex: 1,
  },
  cardTitle: {
    color: LifeOSColors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  cardTitleDone: {
    color: LifeOSColors.textSecondary,
  },
  cardMeta: {
    color: LifeOSColors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  iconBtn: {
    padding: 6,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: LifeOSSpacing.md,
  },
  dayCell: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: LifeOSRadius.sm,
    backgroundColor: LifeOSColors.background,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
  },
  dayCellDone: {
    backgroundColor: LifeOSColors.accent,
    borderColor: LifeOSColors.accent,
  },
  dayLabel: {
    color: LifeOSColors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  dayLabelDone: {
    color: LifeOSColors.accentText,
    fontWeight: '700',
  },
});
