import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '@/components/lifeos/ErrorBanner';
import { TaskFormModal, TaskFormValues } from '@/components/lifeos/TaskFormModal';
import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '@/constants/lifeosTheme';
import { useAuth } from '@/context/AuthContext';
import {
  createOpravilo,
  deleteOpravilo,
  getOpravilaByUser,
  toggleOpraviloDokoncano,
  updateOpravilo,
} from '@/db/opravilaRepository';
import { OpravilaPogled, Opravilo } from '@/types/models';
import {
  filterOpravilaByView,
  formatDateShortSi,
  getWeekDates,
  getWeekdayShortSi,
  isOverdue,
  toIsoDate,
} from '@/utils/dateUtils';

const POGLEDI: { key: OpravilaPogled; label: string }[] = [
  { key: 'dnevno', label: 'Danes' },
  { key: 'tedensko', label: 'Teden' },
  { key: 'vsa', label: 'Vsa' },
  { key: 'dokoncana', label: 'Dokončana' },
];

export default function OpravilaScreen() {
  const { user } = useAuth();
  const [opravila, setOpravila] = useState<Opravilo[]>([]);
  const [quickNaslov, setQuickNaslov] = useState('');
  const [pogled, setPogled] = useState<OpravilaPogled>('dnevno');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Opravilo | null>(null);

  const today = toIsoDate();

  const naloziOpravila = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      const seznam = await getOpravilaByUser(user.id);
      setOpravila(seznam);
    } catch {
      setError('Napaka pri nalaganju opravil iz lokalne baze.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      naloziOpravila();
    }, [naloziOpravila])
  );

  const handleQuickAdd = async () => {
    if (!user || !quickNaslov.trim()) return;
    try {
      setError(null);
      await createOpravilo({
        uporabnik_id: user.id,
        naslov: quickNaslov,
        rok: pogled === 'dnevno' || pogled === 'tedensko' ? today : null,
      });
      setQuickNaslov('');
      await naloziOpravila();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Opravila ni bilo mogoče dodati.');
    }
  };

  const handleSaveModal = async (values: TaskFormValues) => {
    if (!user) return;
    if (editingTask) {
      await updateOpravilo(editingTask.id, values);
    } else {
      await createOpravilo({
        uporabnik_id: user.id,
        ...values,
      });
    }
    await naloziOpravila();
  };

  const handleToggle = async (item: Opravilo) => {
    try {
      setError(null);
      await toggleOpraviloDokoncano(item.id, item.dokoncano === 0);
      await naloziOpravila();
    } catch {
      setError('Statusa opravila ni bilo mogoče posodobiti.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await deleteOpravilo(id);
      await naloziOpravila();
    } catch {
      setError('Opravila ni bilo mogoče izbrisati.');
    }
  };

  const openNewModal = () => {
    setEditingTask(null);
    setModalVisible(true);
  };

  const openEditModal = (task: Opravilo) => {
    setEditingTask(task);
    setModalVisible(true);
  };

  const filtriranaOpravila = useMemo(
    () => filterOpravilaByView(opravila, pogled, today),
    [opravila, pogled, today]
  );

  const weekSummary = useMemo(() => {
    const dates = getWeekDates(today);
    return dates.map((datum) => ({
      datum,
      dan: getWeekdayShortSi(datum),
      stevilo: opravila.filter((o) => o.dokoncano === 0 && o.rok === datum).length,
      jeDanes: datum === today,
    }));
  }, [opravila, today]);

  const stAktivnih = opravila.filter((o) => o.dokoncano === 0).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Opravila</Text>
          <Text style={styles.subtitle}>
            {stAktivnih} aktivnih · {formatDateShortSi(today)}
          </Text>
        </View>
        <Pressable style={styles.newButton} onPress={openNewModal}>
          <Ionicons name="add" size={18} color={LifeOSColors.accentText} />
          <Text style={styles.newButtonText}>Novo</Text>
        </Pressable>
      </View>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={naloziOpravila}
          onDismiss={() => setError(null)}
        />
      )}

      <View style={styles.quickAddRow}>
        <TextInput
          style={styles.quickInput}
          placeholder="Hitro dodaj opravilo..."
          placeholderTextColor={LifeOSColors.textMuted}
          value={quickNaslov}
          onChangeText={setQuickNaslov}
          onSubmitEditing={handleQuickAdd}
          returnKeyType="done"
        />
        <Pressable style={styles.quickAddBtn} onPress={handleQuickAdd}>
          <Text style={styles.quickAddBtnText}>+</Text>
        </Pressable>
      </View>

      <View style={styles.viewTabs}>
        {POGLEDI.map((p) => (
          <Pressable
            key={p.key}
            style={[styles.viewTab, pogled === p.key && styles.viewTabActive]}
            onPress={() => setPogled(p.key)}
          >
            <Text
              style={[styles.viewTabText, pogled === p.key && styles.viewTabTextActive]}
            >
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {pogled === 'tedensko' && (
        <View style={styles.weekStrip}>
          {weekSummary.map((d) => (
            <View
              key={d.datum}
              style={[styles.weekDay, d.jeDanes && styles.weekDayToday]}
            >
              <Text style={[styles.weekDayLabel, d.jeDanes && styles.weekDayLabelToday]}>
                {d.dan}
              </Text>
              <Text style={styles.weekDayCount}>{d.stevilo}</Text>
            </View>
          ))}
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={LifeOSColors.textPrimary} />
        </View>
      ) : (
        <FlatList
          data={filtriranaOpravila}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                naloziOpravila();
              }}
              tintColor={LifeOSColors.textPrimary}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              V tem pogledu trenutno ni opravil.
            </Text>
          }
          renderItem={({ item }) => {
            const done = item.dokoncano === 1;
            const overdue = isOverdue(item.rok, item.dokoncano, today);

            return (
              <View style={styles.card}>
                <Pressable
                  style={styles.checkboxHit}
                  onPress={() => handleToggle(item)}
                  hitSlop={6}
                >
                  <View style={[styles.checkbox, done && styles.checkboxDone]}>
                    {done && (
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={LifeOSColors.accentText}
                      />
                    )}
                  </View>
                </Pressable>

                <Pressable style={styles.cardBody} onPress={() => openEditModal(item)}>
                  <Text style={[styles.cardTitle, done && styles.cardTitleDone]}>
                    {item.naslov}
                  </Text>
                  {item.opis ? (
                    <Text style={styles.cardDesc} numberOfLines={1}>
                      {item.opis}
                    </Text>
                  ) : null}
                  <View style={styles.metaRow}>
                    <Text style={styles.badge}>{item.prioriteta}</Text>
                    {item.rok && (
                      <Text style={[styles.metaText, overdue && styles.overdueText]}>
                        {overdue ? 'Zamujeno · ' : 'Rok: '}
                        {formatDateShortSi(item.rok)}
                      </Text>
                    )}
                    {item.opomnik && (
                      <Text style={styles.metaText}>⏰ {item.opomnik.slice(11)}</Text>
                    )}
                  </View>
                </Pressable>

                <Pressable
                  style={styles.iconBtn}
                  onPress={() => openEditModal(item)}
                  hitSlop={6}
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
                  hitSlop={6}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={LifeOSColors.textMuted}
                  />
                </Pressable>
              </View>
            );
          }}
        />
      )}

      <TaskFormModal
        visible={modalVisible}
        initialTask={editingTask}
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
  quickAddRow: {
    flexDirection: 'row',
    gap: LifeOSSpacing.sm,
    paddingHorizontal: LifeOSSpacing.xl,
    paddingTop: LifeOSSpacing.lg,
  },
  quickInput: {
    flex: 1,
    backgroundColor: LifeOSColors.surface,
    color: LifeOSColors.textPrimary,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  quickAddBtn: {
    width: 44,
    borderRadius: LifeOSRadius.md,
    backgroundColor: LifeOSColors.surfaceElevated,
    borderWidth: 1,
    borderColor: LifeOSColors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickAddBtnText: {
    color: LifeOSColors.textPrimary,
    fontSize: 20,
    fontWeight: '500',
  },
  viewTabs: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: LifeOSSpacing.xl,
    paddingVertical: LifeOSSpacing.md,
  },
  viewTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: LifeOSRadius.sm,
  },
  viewTabActive: {
    backgroundColor: LifeOSColors.surfaceElevated,
    borderWidth: 1,
    borderColor: LifeOSColors.borderStrong,
  },
  viewTabText: {
    color: LifeOSColors.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  viewTabTextActive: {
    color: LifeOSColors.textPrimary,
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: LifeOSSpacing.xl,
    paddingBottom: LifeOSSpacing.md,
    gap: 6,
  },
  weekDay: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: LifeOSRadius.sm,
    backgroundColor: LifeOSColors.surface,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
  },
  weekDayToday: {
    borderColor: LifeOSColors.accent,
  },
  weekDayLabel: {
    color: LifeOSColors.textMuted,
    fontSize: 11,
  },
  weekDayLabelToday: {
    color: LifeOSColors.textPrimary,
    fontWeight: '600',
  },
  weekDayCount: {
    color: LifeOSColors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: LifeOSSpacing.xl,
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LifeOSColors.surface,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.lg,
    padding: LifeOSSpacing.md,
    marginBottom: LifeOSSpacing.sm,
  },
  checkboxHit: {
    marginRight: LifeOSSpacing.md,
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
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    color: LifeOSColors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  cardTitleDone: {
    color: LifeOSColors.textMuted,
    textDecorationLine: 'line-through',
  },
  cardDesc: {
    color: LifeOSColors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  badge: {
    color: LifeOSColors.textSecondary,
    fontSize: 11,
    textTransform: 'capitalize',
    backgroundColor: LifeOSColors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  metaText: {
    color: LifeOSColors.textMuted,
    fontSize: 11,
  },
  overdueText: {
    color: LifeOSColors.textPrimary,
    fontWeight: '600',
  },
  iconBtn: {
    padding: 6,
    marginLeft: 2,
  },
});
