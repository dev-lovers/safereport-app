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

import { ReportContextData, ReportDraft, Result } from '../types';

const ReportContext = createContext<ReportContextData | null>(null);

export const ReportProvider = ({ children }: { children: ReactNode }) => {
  const [reportDraft, setReportDraft] = useState<ReportDraft | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('reportDraft');
        if (!stored) return;

        const parsed = JSON.parse(stored) as Partial<ReportDraft>;
        const valid =
          parsed &&
          typeof parsed.title === 'string' &&
          typeof parsed.description === 'string' &&
          (parsed.mediaUri === undefined || typeof parsed.mediaUri === 'string') &&
          (parsed.location === undefined ||
            (parsed.location &&
              typeof parsed.location.latitude === 'number' &&
              typeof parsed.location.longitude === 'number')) &&
          typeof parsed.timestamp === 'string';

        if (valid) {
          setReportDraft(parsed as ReportDraft);
        } else {
          await AsyncStorage.removeItem('reportDraft');
        }
      } catch (err) {
        if (__DEV__) console.error('Erro ao carregar rascunho de relatório:', err);
        try {
          await AsyncStorage.removeItem('reportDraft');
        } catch {}
      }
    })();
  }, []);

  const updateReportDraft = useCallback(
    async (data: Partial<ReportDraft>): Promise<Result<'PERSISTENCE'>> => {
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
        return { ok: true };
      } catch (err) {
        if (__DEV__) console.error('Erro ao persistir rascunho de relatório:', err);

        setReportDraft(reportDraft ?? null);
        return {
          ok: false,
          code: 'PERSISTENCE',
          message: 'Não foi possível salvar o rascunho no dispositivo.',
        };
      }
    },
    [reportDraft],
  );

  const clearReportDraft = useCallback(async (): Promise<Result<'PERSISTENCE'>> => {
    setReportDraft(null);
    try {
      await AsyncStorage.removeItem('reportDraft');
      return { ok: true };
    } catch (err) {
      if (__DEV__) console.error('Erro ao limpar rascunho de relatório:', err);
      return {
        ok: false,
        code: 'PERSISTENCE',
        message: 'Não foi possível limpar o rascunho do dispositivo.',
      };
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
