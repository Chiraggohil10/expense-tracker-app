import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { adminApi, businessApi } from '../api/endpoints';
import { useAuth } from './AuthContext';

const BusinessContext = createContext(null);

export function BusinessProvider({ children }) {
  const { user, isAdmin } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);

  const refreshBusinesses = useCallback(async () => {
    if (!user) {
      setBusinesses([]);
      setSelectedBusinessId('');
      return [];
    }
    setLoadingBusinesses(true);
    try {
      const res = isAdmin
        ? await adminApi.businesses()
        : await businessApi.list();
      const list = res.businesses || [];
      setBusinesses(list);
      setSelectedBusinessId((prev) => {
        if (list.length <= 1) {
          return '';
        }
        if (prev && list.some((b) => b._id === prev)) {
          return prev;
        }
        return '';
      });
      return list;
    } catch {
      return [];
    } finally {
      setLoadingBusinesses(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    refreshBusinesses();
  }, [refreshBusinesses]);

  const selectedBusiness = useMemo(
    () => businesses.find((b) => b._id === selectedBusinessId) || null,
    [businesses, selectedBusinessId]
  );

  const value = useMemo(
    () => ({
      businesses,
      selectedBusinessId,
      setSelectedBusinessId,
      selectedBusiness,
      hasMultipleBusinesses: businesses.length > 1,
      loadingBusinesses,
      refreshBusinesses,
    }),
    [
      businesses,
      selectedBusinessId,
      selectedBusiness,
      loadingBusinesses,
      refreshBusinesses,
    ]
  );

  return (
    <BusinessContext.Provider value={value}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error('useBusiness must be used inside BusinessProvider');
  }
  return ctx;
}
