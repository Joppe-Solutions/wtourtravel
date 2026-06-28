import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppText } from '@/components/base';
import { ArrowLeftIcon, EnvelopeIcon, HeroIcon, PhoneIcon } from '@/components/icons';
import { RootStackParamList } from '@/navigation/types';
import { useBrandColors, useBrandMeta } from '@/theme/brandStore';
import { radii, spacing } from '@theme';

type FaqItem = {
  question: string;
  answer: string;
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Como iniciar uma corrida de transfer no aeroporto?',
    answer:
      'Confira o checklist do veículo, abra a reserva na tela inicial, confira embarque e voo, toque em "Iniciar corrida" e siga as etapas no mapa até registrar as evidências de embarque e desembarque.',
  },
  {
    question: 'O que fazer se o voo atrasar?',
    answer:
      'Acompanhe o horário atualizado na reserva, mantenha contato com a central de operações e aguarde orientação antes de registrar no-show. Documente a situação com fotos se solicitado.',
  },
  {
    question: 'Quantas fotos preciso registrar?',
    answer:
      'São obrigatórias duas fotos em cada etapa de embarque e duas no desembarque. Use boa iluminação e mostre placa do veículo ou ponto de encontro quando aplicável.',
  },
  {
    question: 'Quando preencher o checklist do veículo?',
    answer:
      'Antes de iniciar o primeiro serviço do dia ou quando a central solicitar. Acesse a aba Checklists e conclua todos os itens pendentes.',
  },
  {
    question: 'Como usar a placa do passageiro no desembarque?',
    answer:
      'Em transfer in, confirme nome e destino antes de sair do aeroporto. Em transfer out, chegue com antecedência ao endereço de embarque e valide bagagens e documentos.',
  },
  {
    question: 'O app funciona offline?',
    answer:
      'Algumas ações ficam na fila local e são sincronizadas quando a internet voltar. Mantenha GPS e dados móveis ativos durante a operação.',
  },
];

export const HelpScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const brand = useBrandColors();
  const { companyName, supportEmail, supportPhone } = useBrandMeta();

  const dial = useCallback(async (phone: string) => {
    const url = `tel:${phone.replace(/\s/g, '')}`;
    if (!(await Linking.canOpenURL(url))) {
      Alert.alert('Não foi possível discar', phone);
      return;
    }
    await Linking.openURL(url);
  }, []);

  const email = useCallback(async (address: string) => {
    const url = `mailto:${address}?subject=${encodeURIComponent('Suporte motorista WTT')}`;
    if (!(await Linking.canOpenURL(url))) {
      Alert.alert('Não foi possível abrir o e-mail', address);
      return;
    }
    await Linking.openURL(url);
  }, []);

  const operationsPhone = supportPhone ?? '(11) 3000-0000';
  const operationsEmail = supportEmail ?? 'operacoes@worldtourtravel.com.br';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityRole="button">
          <HeroIcon icon={ArrowLeftIcon} size={22} color={brand.textPrimary} />
          <AppText variant="label">Voltar</AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <AppText variant="overline" color="textMuted">
            Suporte
          </AppText>
          <AppText variant="displayMd">Ajuda</AppText>
          <AppText variant="bodySm" color="textSecondary">
            Central de operações {companyName ? `• ${companyName}` : ''}
          </AppText>
        </View>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Contato da central
          </AppText>
          <AppText variant="bodySm" color="textSecondary" style={styles.helper}>
            Em caso de dúvida, atraso de voo, endereço incorreto ou incidente na corrida, fale com a operação.
          </AppText>
          <AppButton
            label={`Ligar • ${operationsPhone}`}
            variant="primary"
            fullWidth
            onPress={() => void dial(operationsPhone)}
            leadingIcon={<HeroIcon icon={PhoneIcon} size={18} color={brand.onPrimary} />}
          />
          <AppButton
            label={`E-mail • ${operationsEmail}`}
            variant="secondary"
            fullWidth
            onPress={() => void email(operationsEmail)}
            leadingIcon={<HeroIcon icon={EnvelopeIcon} size={18} color={brand.primary} />}
          />
        </AppCard>

        <AppText variant="titleSm" style={styles.faqTitle}>
          FAQ — dia a dia do motorista
        </AppText>

        {FAQ_ITEMS.map((item) => (
          <AppCard key={item.question} variant="outlined" radius="lg" padding="lg" style={styles.faqCard}>
            <AppText variant="titleSm">{item.question}</AppText>
            <AppText variant="bodySm" color="textSecondary">
              {item.answer}
            </AppText>
          </AppCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    marginBottom: spacing.xxs,
  },
  helper: {
    marginBottom: spacing.xs,
  },
  faqTitle: {
    marginBottom: spacing.sm,
  },
  faqCard: {
    marginBottom: spacing.sm,
    gap: spacing.xs,
    borderRadius: radii.lg,
  },
});
