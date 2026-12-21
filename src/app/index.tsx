import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createOpravilo,
  deleteOpravilo,
  ensureDefaultUser,
  getOpravilaByUser,
  toggleOpraviloDokoncano,
} from '../db/opravilaRepository';
import { Opravilo, Prioriteta } from '../types/models';

type FilterTip = 'vsa' | 'aktivna' | 'dokoncana';

const PRIORITETE: Prioriteta[] = ['nizka', 'srednja', 'visoka'];

export default function OpravilaScreen() {
  const [opravila, setOpravila] = useState<Opravilo[]>([]);
  const [naslov, setNaslov] = useState('');
  const [prioriteta, setPrioriteta] = useState<Prioriteta>('srednja');
  const [filter, setFilter] = useState<FilterTip>('vsa');
  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const naloziOpravila = useCallback(async (uid: number) => {
    try {
      setError(null);
      const seznam = await getOpravilaByUser(uid);
      setOpravila(seznam);
    } catch {
      setError('Napaka pri nalaganju opravil iz lokalne baze.');
    }
  }, []);

  useEffect(() => {
    let aktivno = true;
    async function init() {
      try {
        const uid = await ensureDefaultUser();
        if (!aktivno) return;
        setUserId(uid);
        await naloziOpravila(uid);
      } catch {
        if (aktivno) {
          setError('Inicializacija baze ni uspela.');
        }
      } finally {
        if (aktivno) {
          setLoading(false);
        }
      }
    }
    init();
    return () => {
      aktivno = false;
    };
  }, [naloziOpravila]);

  const handleDodaj = async () => {
    const cistNaslov = naslov.trim();
    if (!cistNaslov || userId === null) return;

    try {
      setError(null);
      await createOpravilo({
        uporabnik_id: userId,
        naslov: cistNaslov,
        prioriteta,
      });
      setNaslov('');
      await naloziOpravila(userId);
    } catch {
      setError('Opravila ni bilo mogoče shraniti.');
    }
  };

  const handleToggle = async (item: Opravilo) => {
    if (userId === null) return;
    try {
      setError(null);
      await toggleOpraviloDokoncano(item.id, item.dokoncano === 0);
      await naloziOpravila(userId);
    } catch {
      setError('Statusa opravila ni bilo mogoče posodobiti.');
    }
  };

  const handleIzbrisi = async (id: number) => {
    if (userId === null) return;
    try {
      setError(null);
      await deleteOpravilo(id);
      await naloziOpravila(userId);
    } catch {
      setError('Opravila ni bilo mogoče izbrisati.');
    }
  };

  const filtriranaOpravila = opravila.filter((o) => {
    if (filter === 'aktivna') return o.dokoncano === 0;
    if (filter === 'dokoncana') return o.dokoncano === 1;
    return true;
  });

  const stAktivnih = opravila.filter((o) => o.dokoncano === 0).length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>LifeOS</Text>
        <Text style={styles.subtitle}>Opravila · {stAktivnih} aktivnih</Text>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Novo opravilo..."
            placeholderTextColor="#737373"
            value={naslov}
            onChangeText={setNaslov}
            onSubmitEditing={handleDodaj}
            returnKeyType="done"
          />
          <Pressable style={styles.addButton} onPress={handleDodaj}>
            <Text style={styles.addButtonText}>Dodaj</Text>
          </Pressable>
        </View>

        <View style={styles.priorityRow}>
          {PRIORITETE.map((p) => (
            <Pressable
              key={p}
              style={[styles.chip, prioriteta === p && styles.chipActive]}
              onPress={() => setPrioriteta(p)}
            >
              <Text style={[styles.chipText, prioriteta === p && styles.chipTextActive]}>
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.filterRow}>
        {(['vsa', 'aktivna', 'dokoncana'] as FilterTip[]).map((f) => (
          <Pressable
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'vsa' ? 'Vsa' : f === 'aktivna' ? 'Aktivna' : 'Dokončana'}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color="#ffffff" />
        </View>
      ) : (
        <FlatList
          data={filtriranaOpravila}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Ni opravil za prikaz.</Text>
          }
          renderItem={({ item }) => {
            const done = item.dokoncano === 1;
            return (
              <View style={styles.taskCard}>
                <Pressable
                  style={styles.taskMain}
                  onPress={() => handleToggle(item)}
                >
                  <View style={[styles.checkbox, done && styles.checkboxDone]}>
                    {done && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <View style={styles.taskInfo}>
                    <Text style={[styles.taskTitle, done && styles.taskTitleDone]}>
                      {item.naslov}
                    </Text>
                    <Text style={styles.taskMeta}>{item.prioriteta}</Text>
                  </View>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => handleIzbrisi(item.id)}
                >
                  <Text style={styles.deleteText}>✕</Text>
                </Pressable>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#262626',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#a3a3a3',
    marginTop: 2,
  },
  errorBox: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 10,
    backgroundColor: '#262626',
    borderLeftWidth: 3,
    borderLeftColor: '#ffffff',
    borderRadius: 6,
  },
  errorText: {
    color: '#f5f5f5',
    fontSize: 13,
  },
  inputSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#171717',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#262626',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  addButton: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#0a0a0a',
    fontWeight: '600',
    fontSize: 14,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#262626',
    backgroundColor: '#171717',
  },
  chipActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  chipText: {
    color: '#a3a3a3',
    fontSize: 12,
    textTransform: 'capitalize',
  },
  chipTextActive: {
    color: '#0a0a0a',
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  filterTabActive: {
    backgroundColor: '#262626',
  },
  filterText: {
    color: '#737373',
    fontSize: 13,
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#737373',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#262626',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  taskMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#737373',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxDone: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  checkmark: {
    color: '#0a0a0a',
    fontSize: 13,
    fontWeight: '700',
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '500',
  },
  taskTitleDone: {
    color: '#737373',
    textDecorationLine: 'line-through',
  },
  taskMeta: {
    color: '#737373',
    fontSize: 11,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  deleteButton: {
    padding: 6,
    marginLeft: 8,
  },
  deleteText: {
    color: '#737373',
    fontSize: 16,
  },
});
