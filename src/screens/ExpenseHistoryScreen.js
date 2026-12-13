import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { adminApi, authApi, businessApi, expenseApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import FilterBottomSheet from '../components/FilterBottomSheet';
import ExportPdfSheet from '../components/ExportPdfSheet';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingView from '../components/LoadingView';
import {
  formatCurrency,
  formatDisplayDate,
  getErrorMessage,
} from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

const EMPTY_FILTERS = {
  businessId: '',
  userId: '',
  startDate: '',
  endDate: '',
};

export default function ExpenseHistoryScreen({ navigation }) {
  const { user, isAdmin } = useAuth();
  const { selectedBusinessId, setSelectedBusinessId } = useBusiness();
  const { showToast } = useToast();

  const [expenses, setExpenses] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0,
  });

  const [businesses, setBusinesses] = useState([]);
  const [usersList, setUsersList] = useState([]);

  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [pdfSheetVisible, setPdfSheetVisible] = useState(false);
  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
    businessId: selectedBusinessId,
  });

  useEffect(() => {
    setFilters((prev) =>
      prev.businessId === selectedBusinessId
        ? prev
        : { ...prev, businessId: selectedBusinessId }
    );
  }, [selectedBusinessId]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasLoadedRef = useRef(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadFilterOptions = useCallback(async () => {
    try {
      if (isAdmin) {
        const [bizRes, usersRes] = await Promise.all([
          adminApi.businesses(),
          adminApi.users(),
        ]);
        setBusinesses(bizRes.businesses || []);
        setUsersList(usersRes.users || []);
      } else {
        const [bizRes, usersRes] = await Promise.all([
          businessApi.list(),
          authApi.users(),
        ]);
        setBusinesses(bizRes.businesses || []);
        setUsersList(usersRes.users || []);
      }
    } catch {
      // Non-fatal
    }
  }, [isAdmin]);

  const loadExpenses = useCallback(
    async (targetPage = 1, append = false, showOverlay = false) => {
      if (showOverlay) {
        setFetching(true);
      }
      try {
        const params = { page: targetPage, limit: 20 };
        if (filters.businessId) {
          params.businessId = filters.businessId;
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
        if (debouncedSearch) {
          params.search = debouncedSearch;
        }

        const res = isAdmin
          ? await adminApi.expenses(params)
          : await expenseApi.list(params);

        setTotalAmount(res.totalAmount || 0);
        setPagination(
          res.pagination || { page: 1, totalPages: 1, totalCount: 0 }
        );
        setExpenses((prev) =>
          append ? [...prev, ...(res.expenses || [])] : res.expenses || []
        );
      } catch (error) {
        showToast(getErrorMessage(error, 'Failed to load expenses'), 'error');
      } finally {
        setInitialLoading(false);
        hasLoadedRef.current = true;
        setFetching(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [isAdmin, filters, debouncedSearch, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadFilterOptions();
    }, [loadFilterOptions])
  );

  useFocusEffect(
    useCallback(() => {
      loadExpenses(1, false, hasLoadedRef.current);
    }, [loadExpenses])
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
    filters.startDate || filters.endDate,
  ].filter(Boolean).length;

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await expenseApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      showToast('Expense deleted.', 'success');
      loadExpenses(1, false, true);
    } catch (error) {
      setDeleteTarget(null);
      showToast(getErrorMessage(error, 'Delete failed'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  if (initialLoading) {
    return <LoadingView />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.topPanel}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Icon
              name="search-outline"
              size={18}
              color={colors.textSecondary}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search expense name..."
              placeholderTextColor={colors.textSecondary}
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={6}>
                <Icon name="close-circle" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.pdfBtn}
            onPress={() => setPdfSheetVisible(true)}
            activeOpacity={0.75}
          >
            <Icon name="document-text-outline" size={18} color="#FFFFFF" />
            <Text style={styles.pdfBtnText}>PDF</Text>
          </TouchableOpacity>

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
              {activeFilterCount > 0 ? `${activeFilterCount}` : 'Filter'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryBar}>
          <View style={styles.summaryLeft}>
            <Icon name="stats-chart-outline" size={16} color={colors.primary} />
            <Text style={styles.summaryLabel}>
              Total ({pagination.totalCount} entries)
            </Text>
          </View>
          <Text style={styles.summaryTotal}>{formatCurrency(totalAmount)}</Text>
        </View>
      </View>

      <View style={styles.listArea}>
        <FlatList
          data={expenses}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadExpenses(1, false, false);
              }}
            />
          }
          ListEmptyComponent={
            !fetching ? (
              <View style={styles.emptyBox}>
                <Icon name="receipt-outline" size={38} color={colors.textSecondary} />
                <Text style={styles.emptyText}>No expenses match your filters.</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const canModify =
              !isAdmin && item.addedBy?._id && item.addedBy._id === user?._id;

            return (
              <View style={[styles.card, cardShadow]}>
                <View style={styles.rowTop}>
                  <View style={styles.flexOne}>
                    <Text style={styles.expName}>{item.expenseName}</Text>
                    <View style={styles.metaRow}>
                      <Icon
                        name="calendar-outline"
                        size={12}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.expMeta}>
                        {formatDisplayDate(item.createdAt)} •{' '}
                        {item.businessId?.name || 'Business'}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Icon
                        name="person-outline"
                        size={12}
                        color={colors.primaryAccent}
                      />
                      <Text style={styles.addedBy}>
                        Added by {item.addedBy?.name || 'Unknown'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
                </View>

                {canModify ? (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() =>
                        navigation.navigate('EditExpense', { expense: item })
                      }
                    >
                      <Icon
                        name="create-outline"
                        size={15}
                        color={colors.primaryAccent}
                      />
                      <Text style={styles.editText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => setDeleteTarget(item)}
                    >
                      <Icon name="trash-outline" size={15} color={colors.danger} />
                      <Text style={styles.deleteText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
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
                  loadExpenses(pagination.page + 1, true, false);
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
        title="Filter Expense History"
        businessOptions={businessOptions}
        userOptions={userOptions}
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

      <ExportPdfSheet
        visible={pdfSheetVisible}
        onClose={() => setPdfSheetVisible(false)}
        filters={filters}
        search={debouncedSearch}
        businesses={businesses}
        usersList={usersList}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Expense"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.expenseName}" (${formatCurrency(
                deleteTarget.amount
              )})?`
            : ''
        }
        confirmText="Delete"
        variant="danger"
        iconName="trash-outline"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 42,
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    paddingHorizontal: 11,
    minHeight: 42,
    borderRadius: 8,
    marginRight: 6,
  },
  pdfBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 4,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 12,
    minHeight: 42,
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
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  summaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: 6,
  },
  summaryTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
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
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  flexOne: {
    flex: 1,
    paddingRight: 10,
  },
  expName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  expMeta: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginLeft: 5,
  },
  addedBy: {
    fontSize: 12.5,
    color: colors.text,
    fontWeight: '500',
    marginLeft: 5,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  editText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryAccent,
    marginLeft: 4,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
    marginLeft: 4,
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
