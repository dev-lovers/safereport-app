import { Occurrence, Victim } from '@types';
import React from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

const MAX_HEIGHT = Dimensions.get('window').height * 0.75;

function translateSituation(situation: string): string {
  const map: Record<string, string> = {
    Dead: 'Morto',
    Wounded: 'Ferido',
  };
  return map[situation] ?? situation;
}

function cleanValue(value?: string | null): string {
  return value && value !== 'Não se aplica' && value !== 'Não identificado' ? value : '—';
}

function translate(value?: string | null): string {
  const map: Record<string, string> = {
    Child: 'Criança',
    Teen: 'Adolescente',
    Adult: 'Adulto',
    Elderly: 'Idoso',
    Male: 'Masculino',
    Female: 'Feminino',
    Other: 'Outro',
    Civilian: 'Civil',
    Police: 'Policial',
    Military: 'Militar',
    Unknown: 'Desconhecido',
    'On Duty': 'Em serviço',
    'Off Duty': 'Fora de serviço',
    Student: 'Estudante',
    Unemployed: 'Desempregado',
    Retired: 'Aposentado',
    Candidate: 'Candidato',
    'Elected Official': 'Cargo Eletivo',
    Running: 'Em campanha',
    Elected: 'Eleito',
    'Not Running': 'Não candidato',
    'Military Police': 'Polícia Militar',
    'Civil Police': 'Polícia Civil',
    'Federal Police': 'Polícia Federal',
    Active: 'Ativo',
    Inactive: 'Inativo',
  };
  return value && map[value] ? map[value] : cleanValue(value);
}

export function OccurrenceModal({ occurrence }: { occurrence: Occurrence }) {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.modalContent, { backgroundColor: colors.elevation?.level2 ?? colors.surface }]}
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
        <Text
          variant="titleMedium"
          style={{ color: colors.onSurface, textAlign: 'center', marginBottom: 6 }}
        >
          {occurrence.contextInfo.mainReason.name}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
          {occurrence.address}
        </Text>
        <Text
          variant="bodyMedium"
          style={{ color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 2 }}
        >
          Data: {new Date(occurrence.date).toLocaleDateString('pt-BR')}
        </Text>
        {occurrence.victims.length > 0 ? (
          occurrence.victims.map((victim: Victim, index: number) => (
            <View key={victim.id} style={{ marginTop: index > 0 ? 16 : 8 }}>
              <Text variant="titleSmall" style={{ color: colors.onSurface }}>
                🧍 Vítima {index + 1}:
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Situação: {translateSituation(victim.situation)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Idade: {victim.age ?? 'Não informada'} ({translate(victim.ageGroup?.name)})
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Gênero: {translate(victim.genre?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Raça: {translate(victim.race)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Tipo: {translate(victim.personType)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Local do ocorrido: {translate(victim.place?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Status de serviço: {translate(victim.serviceStatus?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Qualificação: {translate(victim.qualifications[0]?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Cargo político: {translate(victim.politicalPosition?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Situação política: {translate(victim.politicalStatus?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Cargo de agente: {translate(victim.agentPosition?.name)}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                • Situação do agente: {translate(victim.agentStatus?.name)}
              </Text>
              {victim.deathDate && (
                <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
                  • Data da morte: {new Date(victim.deathDate).toLocaleDateString('pt-BR')}
                </Text>
              )}
            </View>
          ))
        ) : (
          <Text variant="bodyMedium" style={{ color: colors.onSurface, marginTop: 8 }}>
            Vítimas: Não
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    padding: 16,
    borderRadius: 12,
    width: '90%',
    maxHeight: MAX_HEIGHT,
    elevation: 6,
  },
});
