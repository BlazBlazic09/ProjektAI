import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '../../constants/lifeosTheme';
import { Navada } from '../../types/models';

interface HabitFormModalProps {
  visible: boolean;
  initialHabit: Navada | null;
  onClose: () => void;
  onSave: (naziv: string, ciljDnevno: number) => Promise<void>;
}

function HabitFormBody({
  initialHabit,
  onClose,
  onSave,
}: Omit<HabitFormModalProps, 'visible'>) {
  const [naziv, setNaziv] = useState(initialHabit?.naziv ?? '');
  const [cilj, setCilj] = useState(String(initialHabit?.cilj_dnevno ?? 1));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!naziv.trim()) {
      setError('Naziv navade ne sme biti prazen.');
      return;
    }
    const parsedCilj = Number(cilj);
    if (!Number.isFinite(parsedCilj) || parsedCilj < 1) {
      setError('Dnevni cilj mora biti vsaj 1.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onSave(naziv.trim(), Math.round(parsedCilj));
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Shranjevanje navade ni uspelo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {initialHabit ? 'Uredi navado' : 'Nova navada'}
        </Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Text style={styles.closeText}>Zapri</Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Text style={styles.label}>Naziv *</Text>
      <TextInput
        style={styles.input}
        placeholder="Npr. 2L vode ali 30 min branja"
        placeholderTextColor={LifeOSColors.textMuted}
        value={naziv}
        onChangeText={setNaziv}
      />

      <Text style={styles.label}>Dnevni cilj (ponovitve)</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={cilj}
        onChangeText={setCilj}
      />

      <Pressable
        style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        onPress={handleSubmit}
        disabled={saving}
      >
        <Text style={styles.saveBtnText}>
          {saving ? 'Shranjujem...' : initialHabit ? 'Shrani spremembe' : 'Dodaj navado'}
        </Text>
      </Pressable>
    </View>
  );
}

export function HabitFormModal({
  visible,
  initialHabit,
  onClose,
  onSave,
}: HabitFormModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {visible && (
          <HabitFormBody
            key={initialHabit?.id ?? 'new'}
            initialHabit={initialHabit}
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: LifeOSSpacing.lg,
  },
  title: {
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
