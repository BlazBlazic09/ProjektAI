import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '../../constants/lifeosTheme';
import { Opravilo, Prioriteta } from '../../types/models';
import { addDays, toIsoDate } from '../../utils/dateUtils';
import { validateTaskInput } from '../../utils/validation';

const PRIORITETE: Prioriteta[] = ['nizka', 'srednja', 'visoka'];

export interface TaskFormValues {
  naslov: string;
  opis: string;
  rok: string;
  opomnik: string;
  prioriteta: Prioriteta;
}

interface TaskFormModalProps {
  visible: boolean;
  initialTask: Opravilo | null;
  onClose: () => void;
  onSave: (values: TaskFormValues) => Promise<void>;
}

function TaskFormBody({
  initialTask,
  onClose,
  onSave,
}: Omit<TaskFormModalProps, 'visible'>) {
  const today = toIsoDate();
  const [naslov, setNaslov] = useState(initialTask?.naslov ?? '');
  const [opis, setOpis] = useState(initialTask?.opis ?? '');
  const [rok, setRok] = useState(initialTask ? (initialTask.rok ?? '') : today);
  const [opomnik, setOpomnik] = useState(initialTask?.opomnik ?? '');
  const [prioriteta, setPrioriteta] = useState<Prioriteta>(
    initialTask?.prioriteta ?? 'srednja'
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const applyReminderTime = (time: string) => {
    const baseDate = rok.trim() || today;
    setOpomnik(`${baseDate} ${time}`);
  };

  const handleSubmit = async () => {
    const validationError = validateTaskInput({
      naslov,
      rok: rok || null,
      opomnik: opomnik || null,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onSave({
        naslov: naslov.trim(),
        opis: opis.trim(),
        rok: rok.trim(),
        opomnik: opomnik.trim(),
        prioriteta,
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Shranjevanje opravila ni uspelo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHeader}>
        <Text style={styles.sheetTitle}>
          {initialTask ? 'Uredi opravilo' : 'Novo opravilo'}
        </Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Text style={styles.closeText}>Zapri</Text>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled">
        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Text style={styles.label}>Naslov *</Text>
        <TextInput
          style={styles.input}
          placeholder="Npr. Dokončaj poročilo"
          placeholderTextColor={LifeOSColors.textMuted}
          value={naslov}
          onChangeText={setNaslov}
        />

        <Text style={styles.label}>Opis</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Dodatne opombe (neobvezno)"
          placeholderTextColor={LifeOSColors.textMuted}
          value={opis}
          onChangeText={setOpis}
          multiline
        />

        <Text style={styles.label}>Prioriteta</Text>
        <View style={styles.chipRow}>
          {PRIORITETE.map((p) => (
            <Pressable
              key={p}
              style={[styles.chip, prioriteta === p && styles.chipActive]}
              onPress={() => setPrioriteta(p)}
            >
              <Text
                style={[styles.chipText, prioriteta === p && styles.chipTextActive]}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Rok (LLLL-MM-DD)</Text>
        <TextInput
          style={styles.input}
          placeholder="2026-12-25"
          placeholderTextColor={LifeOSColors.textMuted}
          value={rok}
          onChangeText={setRok}
          autoCapitalize="none"
        />
        <View style={styles.chipRow}>
          <Pressable style={styles.quickBtn} onPress={() => setRok(today)}>
            <Text style={styles.quickBtnText}>Danes</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setRok(addDays(today, 1))}>
            <Text style={styles.quickBtnText}>Jutri</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setRok(addDays(today, 7))}>
            <Text style={styles.quickBtnText}>+7 dni</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setRok('')}>
            <Text style={styles.quickBtnText}>Brez</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Opomnik (LLLL-MM-DD UU:mm)</Text>
        <TextInput
          style={styles.input}
          placeholder="2026-12-25 09:00"
          placeholderTextColor={LifeOSColors.textMuted}
          value={opomnik}
          onChangeText={setOpomnik}
          autoCapitalize="none"
        />
        <View style={styles.chipRow}>
          <Pressable
            style={styles.quickBtn}
            onPress={() => applyReminderTime('09:00')}
          >
            <Text style={styles.quickBtnText}>09:00</Text>
          </Pressable>
          <Pressable
            style={styles.quickBtn}
            onPress={() => applyReminderTime('14:00')}
          >
            <Text style={styles.quickBtnText}>14:00</Text>
          </Pressable>
          <Pressable
            style={styles.quickBtn}
            onPress={() => applyReminderTime('18:00')}
          >
            <Text style={styles.quickBtnText}>18:00</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setOpomnik('')}>
            <Text style={styles.quickBtnText}>Brez</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Pressable
        style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        onPress={handleSubmit}
        disabled={saving}
      >
        <Text style={styles.saveBtnText}>
          {saving ? 'Shranjujem...' : initialTask ? 'Shrani spremembe' : 'Dodaj opravilo'}
        </Text>
      </Pressable>
    </View>
  );
}

export function TaskFormModal({
  visible,
  initialTask,
  onClose,
  onSave,
}: TaskFormModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {visible && (
          <TaskFormBody
            key={initialTask?.id ?? 'new'}
            initialTask={initialTask}
            onClose={onClose}
            onSave={onSave}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: LifeOSColors.surface,
    borderTopLeftRadius: LifeOSRadius.lg,
    borderTopRightRadius: LifeOSRadius.lg,
    borderTopWidth: 1,
    borderColor: LifeOSColors.border,
    padding: LifeOSSpacing.xl,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: LifeOSSpacing.lg,
  },
  sheetTitle: {
    color: LifeOSColors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  closeText: {
    color: LifeOSColors.textSecondary,
    fontSize: 14,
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
  label: {
    color: LifeOSColors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginTop: LifeOSSpacing.md,
    marginBottom: 6,
  },
  input: {
    backgroundColor: LifeOSColors.background,
    color: LifeOSColors.textPrimary,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  multiline: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: LifeOSSpacing.sm,
    marginTop: LifeOSSpacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: LifeOSRadius.full,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    backgroundColor: LifeOSColors.background,
  },
  chipActive: {
    backgroundColor: LifeOSColors.accent,
    borderColor: LifeOSColors.accent,
  },
  chipText: {
    color: LifeOSColors.textSecondary,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  chipTextActive: {
    color: LifeOSColors.accentText,
    fontWeight: '600',
  },
  quickBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LifeOSRadius.sm,
    backgroundColor: LifeOSColors.surfaceElevated,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
  },
  quickBtnText: {
    color: LifeOSColors.textSecondary,
    fontSize: 12,
  },
  saveBtn: {
    backgroundColor: LifeOSColors.accent,
    borderRadius: LifeOSRadius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: LifeOSSpacing.xl,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: LifeOSColors.accentText,
    fontSize: 15,
    fontWeight: '600',
  },
});
