import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppCard, AppText } from '@/components/base';
import { ChevronRightIcon, HeroIcon } from '@/components/icons';
import { RootStackParamList } from '@/navigation/types';
import { spacing } from '@theme';
import { useBrandColors } from '@/theme/brandStore';
import type { PendingChecklist } from '@/types/checklist';

type Props = {
  item: PendingChecklist;
  onPress?: () => void;
};

export const JourneyChecklistBanner: React.FC<Props> = ({ item, onPress }) => {
  const brand = useBrandColors();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    navigation.navigate('ChecklistFill', {
      checklistTemplateId: item.checklistTemplateId,
      vehicleId: item.vehicleId,
      bookingId: item.bookingId,
      vehicleChecklistId: item.vehicleChecklistId,
      title: item.title,
      vehicleLabel: item.vehicleLabel,
      bookingCode: item.bookingCode ?? item.bookingLabel,
      templateJson: item.template ? JSON.stringify(item.template) : undefined,
    });
  };

  const isStart = item.reason === 'journey_start';

  return (
    <Pressable onPress={handlePress} accessibilityRole="button">
      <AppCard
        variant="elevated"
        radius="lg"
        padding="md"
        style={[styles.card, { borderColor: brand.primary, borderWidth: 1 }]}
      >
        <AppText variant="overline" style={{ color: brand.primary }}>
          {isStart ? 'Obrigatório — início de jornada' : 'Fim de jornada pendente'}
        </AppText>
        <AppText variant="titleSm">{item.title}</AppText>
        <AppText variant="bodySm" color="textSecondary">
          {isStart
            ? 'Preencha este checklist para começar a trabalhar hoje.'
            : 'Registre o encerramento do seu dia de trabalho.'}
        </AppText>
        <View style={styles.row}>
          <AppText variant="label" style={{ color: brand.primary }}>
            Preencher agora
          </AppText>
          <HeroIcon icon={ChevronRightIcon} size={18} color={brand.primary} />
        </View>
      </AppCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
});
