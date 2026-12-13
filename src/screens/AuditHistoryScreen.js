import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { adminApi, auditApi, authApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import FilterBottomSheet from '../components/FilterBottomSheet';
import LoadingView from '../components/LoadingView';
import {
  formatCurrency,
  formatDisplayDate,
  formatDisplayDateTime,
  getErrorMessage,
} from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

const EMPTY_FILTERS = {
  businessId: '',
  userId: '',
  action: '',
  startDate: '',
  endDate: '',
};

const ENTITY_TABS = [
  { key: '', label: 'All' },
  { key: 'EXPENSE', label: 'Expenses' },
  { key: 'INCOME', label: 'Incomes' },
  { key: 'BUSINESS', label: 'Business' },
  { key: 'EXPENSE_NAME', label: 'Names' },
];

const ENTITY_LABELS = {
  EXPENSE: 'Expense',
  INCOME: 'Income',
  BUSINESS: 'Business',
  EXPENSE_NAME: 'Expense Name',
};

function renderDiffDetails(log) {
  const prev = log.previousData;
  const next = log.newData;

  if (log.entityType === 'INCOME' && prev) {
    if (log.action === 'DELETE') {
      return (
        <View style={styles.detailBox}>
          <Text style={styles.detailText}>
            Deleted: {prev.note} • {formatCurrency(prev.amount)} •{' '}
            {formatDisplayDate(prev.date)} ({prev.allocation})
          </Text>
          {prev.businessName ? (
            <Text style={styles.detailSub}>Business: {prev.businessName}</Text>
          ) : null}
        </View>
      );
    }

    if (log.action === 'EDIT' && next) {
      return (
        <View style={styles.detailBox}>
          <Text style={styles.detailText}>
            Before: {prev.note} • {formatCurrency(prev.amount)} • {prev.allocation}
          </Text>
          <Text style={[styles.detailText, styles.afterText]}>
            After: {next.note} • {formatCurrency(next.amount)} • {next.allocation}
          </Text>
        </View>
      );
    }
  }

  if (log.entityType === 'EXPENSE' && prev) {
    if (log.action === 'DELETE') {
      return (
        <View style={styles.detailBox}>
          <Text style={styles.detailText}>
            Deleted: {prev.expenseName} • {formatCurrency(prev.amount)} •{' '}
            {formatDisplayDate(prev.date)}
          </Text>
          {prev.businessName ? (
            <Text style={styles.detailSub}>Business: {prev.businessName}</Text>
          ) : null}
        </View>
      );
    }

    if (log.action === 'EDIT' && next) {
      return (
        <View style={styles.detailBox}>
          <Text style={styles.detailText}>
            Before: {prev.expenseName} • {formatCurrency(prev.amount)} •{' '}
            {formatDisplayDate(prev.date)} ({prev.businessName})
          </Text>
          <Text style={[styles.detailText, styles.afterText]}>
            After: {next.expenseName} • {formatCurrency(next.amount)} •{' '}
            {formatDisplayDate(next.date)} ({next.businessName})
          </Text>
        </View>
      );
    }
  }

  return (
    <View style={styles.detailBox}>
      <Text style={styles.detailText}>{log.summary}</Text>
    </View>
  );
}

export default function AuditHistoryScreen() {
  const { isAdmin } = useAuth();
  const { businesses, selectedBusinessId, setSelectedBusinessId } = useBusiness();
  const { showToast } = useToast();

  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0,
  });
  const [usersList, setUsersList] = useState([]);

  const [entityType, setEntityType] = useState('');
  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
    businessId: selectedBusinessId,
  });
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  useEffect(() => {
    setFilters((prev) =>
      prev.businessId === selectedBusinessId
        ? prev
        : { ...prev, businessId: selectedBusinessId }
    );
  }, [selectedBusinessId]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasLoadedRef = useRef(false);

  const loadUsers = useCallback(async () => {
    try {
      const res = isAdmin ? await adminApi.users() : await authApi.users();
      setUsersList(res.users || []);
    } catch {
      // Non-fatal
    }
  }, [isAdmin]);

  const loadAuditLogs = useCallback(
    async (targetPage = 1, append = false, showOverlay = false) => {
      if (showOverlay) {
        setFetching(true);
      }
      try {
        const params = { page: targetPage, limit: 20 };
        if (filters.businessId && entityType !== 'EXPENSE_NAME') {
          params.businessId = filters.businessId;
        }
        if (entityType) {
          params.entityType = entityType;
        }
        if (filters.action) {
          params.action = filters.action;
        }
        if (filters.userId) {
          params.userId = filters.userId;
        }
        if (filters.startDate) {
          params.startDate = filters.startDate;
        }
        if (filters.endDate) {
          params.endDate = filters.endDate;
        }

        const res = await auditApi.list(params);
        setPagination(
          res.pagination || { page: 1, totalPages: 1, totalCount: 0 }
        );
        setLogs((prev) =>
          append ? [...prev, ...(res.logs || [])] : res.logs || []
        );
      } catch (error) {
        showToast(getErrorMessage(error, 'Failed to load audit history'), 'error');
      } finally {
        setInitialLoading(false);
        hasLoadedRef.current = true;
        setFetching(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [entityType, filters, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadUsers();
    }, [loadUsers])
  );

  useFocusEffect(
    useCallback(() => {
      loadAuditLogs(1, false, hasLoadedRef.current);
    }, [loadAuditLogs])
  );

  const businessOptions = useMemo(
    () => businesses.map((b) => ({ label: b.name, value: b._id })),
    [businesses]
  );

  const userOptions = useMemo(
    () => usersList.map((u) => ({ label: u.name, value: u._id })),
    [usersList]
  );

  const activeFilterCount = [
    filters.businessId,
    filters.userId,
    filters.action,
    filters.startDate || filters.endDate,
  ].filter(Boolean).length;

  if (initialLoading) {
    return <LoadingView />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.topPanel}>
        <View style={styles.headerRow}>
          <View style={styles.countRow}>
            <Icon name="shield-checkmark-outline" size={18} color={colors.primary} />
            <Text style={styles.countText}>
              {pagination.totalCount} audit event(s)
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.filterBtn,
              activeFilterCount > 0 && styles.filterBtnActive,
            ]}
            onPress={() => setFilterSheetVisible(true)}
            activeOpacity={0.75}
          >
            <Icon
              name="options-outline"
              size={18}
              color={activeFilterCount > 0 ? '#FFFFFF' : colors.primary}
            />
            <Text
              style={[
                styles.filterBtnText,
                activeFilterCount > 0 && styles.filterBtnTextActive,
              ]}
            >
              {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filter'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabRow}>
          {ENTITY_TABS.map((tab) => {
            const active = entityType === tab.key;
            return (
              <TouchableOpacity
                key={tab.key || 'ALL'}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
                onPress={() => setEntityType(tab.key)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.listArea}>
        <FlatList
          data={logs}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadAuditLogs(1, false, false);
              }}
            />
          }
          ListEmptyComponent={
            !fetching ? (
              <View style={styles.emptyBox}>
                <Icon name="time-outline" size={38} color={colors.textSecondary} />
                <Text style={styles.emptyText}>
                  No edit or delete activity recorded yet.
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const isDelete = item.action === 'DELETE';
            return (
              <View style={[styles.card, cardShadow]}>
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.actionBadge,
                      isDelete ? styles.deleteBadge : styles.editBadge,
                    ]}
                  >
                    <Icon
                      name={isDelete ? 'trash-outline' : 'create-outline'}
                      size={13}
                      color={isDelete ? colors.danger : colors.warning}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        isDelete ? styles.deleteText : styles.editText,
                      ]}
                    >
                      {isDelete ? 'DELETED' : 'EDITED'}
                    </Text>
                  </View>

                  <Text style={styles.entityBadge}>
                    {ENTITY_LABELS[item.entityType] || item.entityType}
                  </Text>
                </View>

                <Text style={styles.summaryTitle}>{item.summary}</Text>

                {renderDiffDetails(item)}

                <View style={styles.footerMeta}>
                  <View style={styles.metaLeft}>
                    <Icon
                      name="person-outline"
                      size={13}
                      color={colors.primaryAccent}
                    />
                    <Text style={styles.performedBy}>
                      By {item.performedByName}
                    </Text>
                  </View>
                  <Text style={styles.timestamp}>
                    {formatDisplayDateTime(item.createdAt)}
                  </Text>
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            pagination.page < pagination.totalPages ? (
              <TouchableOpacity
                style={styles.loadMoreBtn}
                disabled={loadingMore}
                onPress={() => {
                  setLoadingMore(true);
                  loadAuditLogs(pagination.page + 1, true, false);
                }}
              >
                <Text style={styles.loadMoreText}>
                  {loadingMore ? 'Loading...' : 'Load More'}
                </Text>
              </TouchableOpacity>
            ) : null
          }
        />

        {fetching ? <LoadingView overlay /> : null}
      </View>

      <FilterBottomSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        title="Filter Audit History"
        businessOptions={businessOptions}
        userOptions={userOptions}
        actionOptions={[
          { label: 'All Actions', value: '' },
          { label: 'Edited Only', value: 'EDIT' },
          { label: 'Deleted Only', value: 'DELETE' },
        ]}
        values={filters}
        onApply={(next) => {
          setFilters(next);
          setSelectedBusinessId(next.businessId || '');
        }}
        onReset={() => {
          setFilters(EMPTY_FILTERS);
          setSelectedBusinessId('');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topPanel: {
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 6,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  filterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 5,
  },
  filterBtnTextActive: {
    color: '#FFFFFF',
  },
  tabRow: {
    flexDirection: 'row',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    marginHorizontal: 3,
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  editBadge: {
    backgroundColor: colors.warningLight,
  },
  deleteBadge: {
    backgroundColor: colors.dangerLight,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 4,
  },
  editText: {
    color: colors.warning,
  },
  deleteText: {
    color: colors.danger,
  },
  entityBadge: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  summaryTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  detailBox: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  detailText: {
    fontSize: 12.5,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  afterText: {
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  detailSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  performedBy: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 5,
  },
  timestamp: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 48,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 10,
    fontSize: 14,
  },
  loadMoreBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
  },
  loadMoreText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
});
