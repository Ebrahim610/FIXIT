// VIEWMODEL for the Request Details screen: one request, its actions, the Report a problem form,
// and the YouTube repair videos.
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { canCancel, isFinished } from '@/models/rules/requestRules';
import { FormErrors, hasErrors, validateReport } from '@/models/rules/validators';
import { mapsSearchUrl, RepairVideo, searchRepairVideos, videoUrl } from '@/models/services/youtube';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';

export const REPORT_REASONS = ['Poor quality', 'Unprofessional behaviour', 'Overcharged', 'Did not show up'];

export function useRequestDetailsViewModel(id: string) {
  const request = useRequestsStore((s) => s.requests.find((r) => r.id === id));
  const loading = useRequestsStore((s) => s.loading);
  const syncError = useRequestsStore((s) => s.syncError);
  const cancelRequest = useRequestsStore((s) => s.cancelRequest);
  const decideEstimate = useRequestsStore((s) => s.decideEstimate);
  const reportDispute = useRequestsStore((s) => s.reportDispute);

  const [showReport, setShowReport] = useState(false);
  const [reason, setReasonValue] = useState('');
  const [details, setDetailsValue] = useState('');
  const [reportErrors, setReportErrors] = useState<FormErrors>({});
  const [actionError, setActionError] = useState<string | null>(null);

  // YouTube videos (Google API)
  const [videos, setVideos] = useState<RepairVideo[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [videosError, setVideosError] = useState<string | null>(null);

  const service = request?.service;

  const loadVideos = async () => {
    if (!service) return;
    setVideosLoading(true);
    setVideosError(null);
    try {
      setVideos(await searchRepairVideos(service));
    } catch (err: any) {
      setVideosError(err?.message ?? 'Could not load videos.');
    } finally {
      setVideosLoading(false);
    }
  };

  useEffect(() => {
    loadVideos();
  }, [service]);

  const openLink = async (url: string, failMessage: string) => {
    try {
      await Linking.openURL(url);
      setActionError(null);
    } catch (err) {
      setActionError(failMessage);
    }
  };

  const setReason = (value: string) => {
    setReasonValue(value);
    setReportErrors((current) => ({ ...current, reason: undefined }));
  };

  const setDetails = (value: string) => {
    setDetailsValue(value);
    setReportErrors((current) => ({ ...current, details: undefined }));
  };

  const submitReport = () => {
    if (!request) return;
    const errors = validateReport(reason, details);
    setReportErrors(errors);
    if (hasErrors(errors)) return;
    reportDispute(request.id, reason, details.trim());
    setShowReport(false);
  };

  return {
    request,
    loading,
    syncError,
    actionError,
    isActive: request ? !isFinished(request) : false,
    canCancel: request ? canCancel(request) : false,
    openInMaps: () => request && openLink(mapsSearchUrl(request.address), 'Could not open Google Maps on this phone.'),
    videos,
    videosLoading,
    videosError,
    reloadVideos: loadVideos,
    openVideo: (videoId: string) => openLink(videoUrl(videoId), 'Could not open YouTube on this phone.'),
    approveEstimate: () => request && decideEstimate(request.id, true),
    declineEstimate: () => request && decideEstimate(request.id, false),
    cancel: () => request && cancelRequest(request.id),
    showReport,
    openReport: () => setShowReport(true),
    reason,
    setReason,
    details,
    setDetails,
    reportErrors,
    submitReport,
  };
}
