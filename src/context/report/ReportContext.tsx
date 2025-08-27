import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { ReportContextData, ReportDraft } from '../types';

const ReportContext = createContext<ReportContextData | null>(null);

export const ReportProvider = ({ children }: { children: ReactNode }) => {
  const [reportDraft, setReportDraft] = useState<ReportDraft | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('reportDraft');
        if (stored) setReportDraft(JSON.parse(stored));
      } catch (err) {
        console.error('Erro ao carregar rascunho de relatório:', err);
      }
    })();
  }, []);

  const updateReportDraft = useCallback(
    async (data: Partial<ReportDraft>) => {
      const updated: ReportDraft = {
        title: data.title ?? reportDraft?.title ?? '',
        description: data.description ?? reportDraft?.description ?? '',
        mediaUri: data.mediaUri ?? reportDraft?.mediaUri,
        location: data.location ?? reportDraft?.location,
        timestamp: new Date().toISOString(),
      };
      setReportDraft(updated);
      try {
        await AsyncStorage.setItem('reportDraft', JSON.stringify(updated));
      } catch (err) {
        console.error('Erro ao persistir rascunho de relatório:', err);
      }
    },
    [reportDraft],
  );

  const clearReportDraft = useCallback(async () => {
    setReportDraft(null);
    try {
      await AsyncStorage.removeItem('reportDraft');
    } catch (err) {
      console.error('Erro ao limpar rascunho de relatório:', err);
    }
  }, []);

  const value = useMemo<ReportContextData>(
    () => ({ reportDraft, updateReportDraft, clearReportDraft }),
    [reportDraft, updateReportDraft, clearReportDraft],
  );

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
};

export function useReportContext() {
  const ctx = useContext(ReportContext);
  if (!ctx) throw new Error('useReportContext deve ser usado dentro de um ReportProvider.');
  return ctx;
}
