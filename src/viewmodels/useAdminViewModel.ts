// VIEWMODEL for the Admin screen (UC-19): the requests customers reported,
// and closing a report with an outcome. RLS lets only an admin read these rows and write the outcome.
import { useState } from 'react';
import { isReportOpen, reportedRequests } from '@/models/rules/requestRules';
import { validateOutcome } from '@/models/rules/validators';
import { errorFeedback, successFeedback } from '@/models/services/feedback';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'success'; message: string } | { kind: 'error'; message: string };

export function useAdminViewModel() {
  const name = useSessionStore((s) => s.profile?.fullName ?? '');
  const signOut = useSessionStore((s) => s.signOut);
  const requests = useRequestsStore((s) => s.requests);
  const refreshing = useRequestsStore((s) => s.loading);
  const refresh = useRequestsStore((s) => s.refresh);
  const syncError = useRequestsStore((s) => s.syncError);
  const closeReport = useRequestsStore((s) => s.closeReport);

  const [closingId, setClosingId] = useState<string | null>(null);
  const [outcome, setOutcomeValue] = useState('');
  const [outcomeError, setOutcomeError] = useState<string | undefined>();
  const [state, setState] = useState<State>({ kind: 'idle' });

  const reports = reportedRequests(requests);

  const startClosing = (id: string) => {
    setClosingId(id);
    setOutcomeValue('');
    setOutcomeError(undefined);
    setState({ kind: 'idle' });
  };

  const setOutcome = (value: string) => {
    setOutcomeValue(value);
    setOutcomeError(undefined);
  };

  const submit = async () => {
    if (!closingId) return;
    const problem = validateOutcome(outcome);
    if (problem) {
      setOutcomeError(problem);
      errorFeedback();
      return;
    }
    setState({ kind: 'loading' });
    const sent = await closeReport(closingId, outcome.trim());
    setClosingId(null);
    setState({
      kind: 'success',
      message: sent ? 'Report closed. The customer can see the outcome.' : 'Saved on this phone. It will be sent when you are back online.',
    });
    successFeedback();
  };

  return {
    name,
    signOut,
    reports,
    openCount: reports.filter(isReportOpen).length,
    isOpen: isReportOpen,
    refreshing,
    refresh,
    syncError,
    closingId,
    startClosing,
    cancelClosing: () => setClosingId(null),
    outcome,
    setOutcome,
    outcomeError,
    state,
    submit,
  };
}
