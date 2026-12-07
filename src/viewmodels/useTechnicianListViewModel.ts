// VIEWMODEL for the Technician List screen: the filters and the matching technicians.
import { useEffect, useState } from 'react';
import { searchTechnicians } from '@/models/rules/technicianSearch';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';

export type ListView = 'List' | 'Map';

export function useTechnicianListViewModel(initialSearch = '', initialCategory = '') {
  const technicians = useTechniciansStore((s) => s.technicians);
  const state = useTechniciansStore((s) => s.state);
  const offlineNotice = useTechniciansStore((s) => s.offlineNotice);
  const loadOnce = useTechniciansStore((s) => s.loadOnce);
  const locateOnce = useTechniciansStore((s) => s.locateOnce);
  const locationNotice = useTechniciansStore((s) => s.locationNotice);
  const myLocation = useTechniciansStore((s) => s.myLocation);
  const located = myLocation !== null;
  const reload = useTechniciansStore((s) => s.load);

  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [topRated, setTopRated] = useState(false);
  const [view, setView] = useState<ListView>('List');

  useEffect(() => {
    loadOnce();
    locateOnce();
  }, [loadOnce, locateOnce]);

  const results = searchTechnicians(technicians, { search, category, onlyAvailable, topRated });

  return {
    search,
    setSearch,
    category,
    setCategory,
    onlyAvailable,
    toggleAvailable: () => setOnlyAvailable((v) => !v),
    topRated,
    toggleTopRated: () => setTopRated((v) => !v),
    view,
    setView: (value: string) => setView(value as ListView),
    results,
    loading: state.kind === 'loading' && technicians.length === 0,
    error: state.kind === 'error' ? state.message : null,
    offlineNotice,
    locationNotice,
    myLocation,
    sortLabel: located ? 'Nearest first' : 'Best rated first',
    reload,
  };
}
