import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppInput, AppText } from '@/components/base';
import { ChevronRightIcon, HeroIcon } from '@/components/icons';
import { EmptyState, ScreenHeader } from '@/components/shared';
import { availabilityApi } from '@/services/api/availability-service';
import { DRIVER_SESSION_EXPIRED_MESSAGE, hasValidDriverSession } from '@/services/api/driver-auth';
import { HttpError } from '@/services/api/httpClient';
import { useAuthStore } from '@/features/auth/store/authStore';
import { spacing, radii, colors } from '@theme';
import { useBrandColors } from '@/theme/brandStore';
import type { DriverAvailabilityEntry, DriverShiftCode } from '@/types/availability';
import { DRIVER_SHIFTS } from '@/types/availability';

function toDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(12, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatWeekday(date: Date): string {
  return date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

type DayEditorState = {
  data: string;
  turno: DriverShiftCode;
  observacao: string;
};

export const AvailabilityScreen: React.FC = () => {
  const brand = useBrandColors();
  const handleDriverAuthFailure = useAuthStore((s) => s.handleDriverAuthFailure);
  const syncSession = useAuthStore((s) => s.syncSession);

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [entries, setEntries] = useState<DriverAvailabilityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<DayEditorState | null>(null);
  const [saving, setSaving] = useState(false);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const weekRangeLabel = useMemo(() => {
    const end = addDays(weekStart, 6);
    const fmt = (d: Date) =>
      d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    return `${fmt(weekStart)} — ${fmt(end)}`;
  }, [weekStart]);

  const from = toDateOnly(weekStart);
  const to = toDateOnly(addDays(weekStart, 6));

  const entryByDate = useMemo(() => {
    const map = new Map<string, DriverAvailabilityEntry>();
    entries.forEach((e) => map.set(e.data, e));
    return map;
  }, [entries]);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const sessionReady = await syncSession();
        if (!sessionReady || !hasValidDriverSession()) {
          await handleDriverAuthFailure();
          setError(DRIVER_SESSION_EXPIRED_MESSAGE);
          setEntries([]);
          return;
        }

        const list = await availabilityApi.list(from, to);
        setEntries(list);
      } catch (err) {
        if (err instanceof HttpError && err.status === 401) {
          await handleDriverAuthFailure();
          setError(DRIVER_SESSION_EXPIRED_MESSAGE);
        } else {
          setError(err instanceof Error ? err.message : 'Erro ao carregar escala');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [from, to, handleDriverAuthFailure, syncSession],
  );

  useFocusEffect(
    useCallback(() => {
      load('initial');
    }, [load]),
  );

  const openEditor = (date: Date) => {
    const data = toDateOnly(date);
    const existing = entryByDate.get(data);
    setEditor({
      data,
      turno: existing?.turno ?? 't06_18',
      observacao: existing?.observacao ?? '',
    });
  };

  const closeEditor = () => setEditor(null);

  const handleSave = async () => {
    if (!editor) return;
    setSaving(true);
    try {
      const saved = await availabilityApi.save({
        data: editor.data,
        turno: editor.turno,
        observacao: editor.observacao.trim() || undefined,
      });
      setEntries((prev) => {
        const next = prev.filter((e) => e.data !== saved.data);
        return [...next, saved].sort((a, b) => a.data.localeCompare(b.data));
      });
      closeEditor();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!editor) return;
    setSaving(true);
    try {
      await availabilityApi.remove(editor.data);
      setEntries((prev) => prev.filter((e) => e.data !== editor.data));
      closeEditor();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover');
    } finally {
      setSaving(false);
    }
  };

  const isPastDay = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const check = new Date(date);
    check.setHours(0, 0, 0, 0);
    return check < today;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top']}>
        <ActivityIndicator color={brand.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} tintColor={brand.primary} />
        }
      >
        <ScreenHeader
          title="Minha escala"
          subtitle="Informe os dias e turnos em que você pode trabalhar."
        />

        {error ? (
          <AppCard variant="outlined" padding="md" style={[styles.errorCard, { borderColor: colors.danger }]}>
            <AppText variant="bodySm" style={{ color: colors.danger }}>{error}</AppText>
          </AppCard>
        ) : null}

        <View style={styles.weekNav}>
          <Pressable
            onPress={() => setWeekStart((w) => addDays(w, -7))}
            style={[styles.navBtn, { borderColor: brand.border }]}
            accessibilityRole="button"
          >
            <AppText variant="label">← Anterior</AppText>
          </Pressable>
          <AppText variant="titleSm" align="center" style={styles.weekLabel}>
            {weekRangeLabel}
          </AppText>
          <Pressable
            onPress={() => setWeekStart((w) => addDays(w, 7))}
            style={[styles.navBtn, { borderColor: brand.border }]}
            accessibilityRole="button"
          >
            <AppText variant="label">Próxima →</AppText>
          </Pressable>
        </View>

        <View style={styles.days}>
          {weekDays.map((day) => {
            const data = toDateOnly(day);
            const entry = entryByDate.get(data);
            const past = isPastDay(day);

            return (
              <Pressable
                key={data}
                onPress={() => openEditor(day)}
                disabled={past}
                style={({ pressed }) => [pressed && !past ? styles.pressed : null]}
              >
                <AppCard
                  variant="elevated"
                  padding="md"
                  style={[
                    styles.dayCard,
                    past ? styles.dayPast : null,
                    entry ? { borderColor: colors.success, borderWidth: 1 } : null,
                  ]}
                >
                  <View style={styles.dayRow}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <AppText variant="overline" color="textMuted">
                        {formatWeekday(day)}
                      </AppText>
                      <AppText variant="titleSm">{formatDayLabel(day)}</AppText>
                      {entry ? (
                        <>
                          <AppText variant="bodySm" style={{ color: colors.success }}>
                            {entry.turnoLabel}
                          </AppText>
                          {entry.observacao ? (
                            <AppText variant="bodySm" color="textSecondary" numberOfLines={2}>
                              {entry.observacao}
                            </AppText>
                          ) : null}
                        </>
                      ) : (
                        <AppText variant="bodySm" color="textMuted">
                          {past ? 'Dia passado' : 'Toque para marcar disponível'}
                        </AppText>
                      )}
                    </View>
                    {!past ? (
                      <HeroIcon icon={ChevronRightIcon} size={18} color={brand.textMuted} />
                    ) : null}
                  </View>
                </AppCard>
              </Pressable>
            );
          })}
        </View>

        {entries.length === 0 ? (
          <EmptyState
            title="Nenhum dia marcado nesta semana"
            description="Toque em um dia para informar seu turno de trabalho."
          />
        ) : null}
      </ScrollView>

      <Modal visible={editor != null} animationType="slide" transparent onRequestClose={closeEditor}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: brand.surface }]}>
            <AppText variant="titleMd" style={styles.modalTitle}>
              Disponibilidade — {editor ? formatDayLabel(new Date(`${editor.data}T12:00:00`)) : ''}
            </AppText>

            <AppText variant="label" color="textMuted" style={styles.fieldLabel}>
              Turno
            </AppText>
            <View style={styles.shiftList}>
              {DRIVER_SHIFTS.map((shift) => {
                const selected = editor?.turno === shift.code;
                return (
                  <Pressable
                    key={shift.code}
                    onPress={() => editor && setEditor({ ...editor, turno: shift.code })}
                    style={[
                      styles.shiftOption,
                      {
                        borderColor: selected ? brand.primary : brand.border,
                        backgroundColor: selected ? brand.primarySoft : brand.background,
                      },
                    ]}
                  >
                    <AppText
                      variant="bodyMd"
                      style={{ color: selected ? brand.primary : brand.text, fontWeight: selected ? '700' : '400' }}
                    >
                      {shift.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <AppInput
              label="Observação (opcional)"
              placeholder="Ex.: só após 8h, troca de veículo..."
              value={editor?.observacao ?? ''}
              onChangeText={(text) => editor && setEditor({ ...editor, observacao: text })}
              multiline
              numberOfLines={3}
              style={styles.obsInput}
            />

            <View style={styles.modalActions}>
              <AppButton
                label={saving ? 'Salvando...' : 'Salvar'}
                variant="primary"
                fullWidth
                disabled={saving}
                onPress={handleSave}
              />
              {entryByDate.has(editor?.data ?? '') ? (
                <AppButton
                  label="Remover disponibilidade"
                  variant="ghost"
                  fullWidth
                  disabled={saving}
                  onPress={handleRemove}
                />
              ) : null}
              <AppButton label="Cancelar" variant="secondary" fullWidth disabled={saving} onPress={closeEditor} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  errorCard: { marginBottom: spacing.md },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  navBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  weekLabel: { flex: 1 },
  days: { gap: spacing.sm },
  dayCard: { marginBottom: 0 },
  dayPast: { opacity: 0.55 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pressed: { opacity: 0.85 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  modalTitle: { marginBottom: spacing.sm },
  fieldLabel: { marginTop: spacing.sm },
  shiftList: { gap: spacing.xs },
  shiftOption: {
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  obsInput: { minHeight: 88, textAlignVertical: 'top' },
  modalActions: { gap: spacing.sm, marginTop: spacing.md },
});
