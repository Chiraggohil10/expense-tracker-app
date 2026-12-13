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
import { adminApi, authApi, businessApi, incomeApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import FilterBottomSheet from '../components/FilterBottomSheet';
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
  action: '',
  startDate: '',
  endDate: '',
};

function formatTakenBy(item) {
  if (item.allocationType === 'PENDING' || !item.allocations?.length) {
    return 'Pending Decision';
  }
  return item.allocations
    .map((a) => `${a.userName}: ${formatCurrency(a.amount)}`)
    .join('  •  ');
}

export default function IncomeHistoryScreen({ navigation }) {
  const { user, isAdmin } = useAuth();
  const { selectedBusinessId, setSelectedBusinessId } = useBusiness();
  const { showToast } = useToast();

  const [incomes, setIncomes] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0,
  });

  const [businesses, setBusinesses] = useState([]);
  const [usersList, setUsersList] = useState([]);

  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
    businessId: selectedBusinessId,
  });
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
    setFilters((prev) =>
      prev.businessId === selectedBusinessId
        ? prev
        : { ...prev, businessId: selectedBusinessId }
    );
  }, [selectedBusinessId]);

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

  const loadIncomes = useCallback(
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
        if (filters.action) {
          params.allocationStatus = filters.action;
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
          ? await adminApi.incomes(params)
          : await incomeApi.list(params);

        setTotalAmount(res.totalAmount || 0);
        setPendingAmount(res.pendingAmount || 0);
        setPagination(
          res.pagination || { page: 1, totalPages: 1, totalCount: 0 }
        );
        setIncomes((prev) =>
          append ? [...prev, ...(res.incomes || [])] : res.incomes || []
        );
      } catch (error) {
        showToast(getErrorMessage(error, 'Failed to load incomes'), 'error');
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
      loadIncomes(1, false, hasLoadedRef.current);
    }, [loadIncomes])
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

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await incomeApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      showToast('Income deleted.', 'success');
      loadIncomes(1, false, true);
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
              placeholder="Search income note..."
              placeholderTextColor={colors.textSecondary}
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={6}>
                <Icon name="close-circle" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>

          {!isAdmin ? (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate('AddIncome')}
              activeOpacity={0.75}
            >
              <Icon name="add" size={18} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          ) : null}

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
          <View>
            <Text style={styles.summaryLabel}>
              Total Income ({pagination.totalCount} entries)
            </Text>
            {pendingAmount > 0 ? (
              <Text style={styles.pendingSub}>
                Pending Decision: {formatCurrency(pendingAmount)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.summaryTotal}>{formatCurrency(totalAmount)}</Text>
        </View>
      </View>

      <View style={styles.listArea}>
        <FlatList
          data={incomes}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadIncomes(1, false, false);
              }}
            />
          }
          ListEmptyComponent={
            !fetching ? (
              <View style={styles.emptyBox}>
                <Icon name="wallet-outline" size={38} color={colors.textSecondary} />
                <Text style={styles.emptyText}>No income entries found.</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const isPending = item.allocationType === 'PENDING';
            const isCreator =
              item.addedBy?._id && item.addedBy._id === user?._id;
            const canEdit = !isAdmin && (isCreator || isPending);
            const canDelete = !isAdmin && isCreator;

            return (
              <View style={[styles.card, cardShadow]}>
                <View style={styles.rowTop}>
                  <View style={styles.flexOne}>
                    <Text style={styles.noteTitle}>{item.note || 'Income'}</Text>
                    <View style={styles.metaRow}>
                      <Icon
                        name="calendar-outline"
                        size={12}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.metaText}>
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

                <View
                  style={[
                    styles.allocBadge,
                    isPending ? styles.pendingBadge : styles.assignedBadge,
                  ]}
                >
                  <Icon
                    name={isPending ? 'time-outline' : 'checkmark-circle-outline'}
                    size={14}
                    color={isPending ? colors.warning : colors.success}
                  />
                  <Text
                    style={[
                      styles.allocText,
                      isPending ? styles.pendingText : styles.assignedText,
                    ]}
                  >
                    {isPending
                      ? 'Pending Decision'
                      : `${
                          item.allocationType === 'AUTO' ? 'Auto Split' : 'Taken by'
                        }: ${formatTakenBy(item)}`}
                  </Text>
                </View>

                {canEdit || canDelete ? (
                  <View style={styles.actions}>
                    {canEdit ? (
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() =>
                          navigation.navigate('AddIncome', { income: item })
                        }
                      >
                        <Icon
                          name="create-outline"
                          size={15}
                          color={colors.primaryAccent}
                        />
                        <Text style={styles.editText}>
                          {isPending && !isCreator ? 'Assign Receiver' : 'Edit'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    {canDelete ? (
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => setDeleteTarget(item)}
                      >
                        <Icon name="trash-outline" size={15} color={colors.danger} />
                        <Text style={styles.deleteText}>Delete</Text>
                      </TouchableOpacity>
                    ) : null}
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
                  loadIncomes(pagination.page + 1, true, false);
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
        title="Filter Income History"
        businessOptions={businessOptions}
        userOptions={userOptions}
        actionLabel="Allocation Status"
        actionOptions={[
          { label: 'All', value: '' },
          { label: 'Assigned', value: 'ASSIGNED' },
          { label: 'Pending Decision', value: 'PENDING' },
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

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Income"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.note}" (${formatCurrency(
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
    marginRight: 6,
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    paddingHorizontal: 10,
    minHeight: 42,
    borderRadius: 8,
    marginRight: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 3,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 11,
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
    marginLeft: 4,
  },
  filterBtnTextActive: {
    color: '#FFFFFF',
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.success,
  },
  pendingSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.warning,
    marginTop: 2,
  },
  summaryTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.success,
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
  noteTitle: {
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
  metaText: {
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
    color: colors.success,
  },
  allocBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 10,
  },
  pendingBadge: {
    backgroundColor: colors.warningLight,
  },
  assignedBadge: {
    backgroundColor: colors.successLight,
  },
  allocText: {
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 6,
    flex: 1,
  },
  pendingText: {
    color: colors.warning,
  },
  assignedText: {
    color: colors.success,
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
