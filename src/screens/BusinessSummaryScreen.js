import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { adminApi, authApi, businessApi, reportApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import FilterBottomSheet from '../components/FilterBottomSheet';
import ExportPdfSheet from '../components/ExportPdfSheet';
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

export default function BusinessSummaryScreen() {
  const { isAdmin } = useAuth();
  const { selectedBusinessId, setSelectedBusinessId } = useBusiness();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('business');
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

  const [grandTotal, setGrandTotal] = useState(0);
  const [financialOverview, setFinancialOverview] = useState(null);
  const [businessBreakdown, setBusinessBreakdown] = useState([]);
  const [userBreakdown, setUserBreakdown] = useState([]);
  const [dateBreakdown, setDateBreakdown] = useState([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);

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

  const loadSummaries = useCallback(
    async (showOverlay = false) => {
      if (showOverlay) {
        setFetching(true);
      }
      try {
        const params = {};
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

        if (isAdmin) {
          const reportsRes = await adminApi.reports(params);
          setGrandTotal(reportsRes.totals?.grandTotal || 0);
          setFinancialOverview(reportsRes.financialOverview || null);
          setBusinessBreakdown(reportsRes.businessSummary || []);
          setUserBreakdown(reportsRes.userSummary || []);
          setDateBreakdown(reportsRes.dateSummary || []);
        } else {
          const bundle = await reportApi.summaryBundle(params);
          setGrandTotal(bundle.grandTotal || 0);
          setFinancialOverview(bundle.financialOverview || null);
          setBusinessBreakdown(bundle.businesses || []);
          setUserBreakdown(bundle.users || []);
          setDateBreakdown(bundle.dates || []);
        }
      } catch (error) {
        showToast(getErrorMessage(error, 'Failed to load summary'), 'error');
      } finally {
        setInitialLoading(false);
        hasLoadedRef.current = true;
        setFetching(false);
        setRefreshing(false);
      }
    },
    [isAdmin, filters, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadFilterOptions();
    }, [loadFilterOptions])
  );

  useFocusEffect(
    useCallback(() => {
      loadSummaries(hasLoadedRef.current);
    }, [loadSummaries])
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

  const tabs = isAdmin
    ? [
        { key: 'business', label: 'Business' },
        { key: 'user', label: 'Partners' },
        { key: 'date', label: 'Date' },
        { key: 'usersDir', label: 'Users' },
      ]
    : [
        { key: 'business', label: 'By Business' },
        { key: 'user', label: 'Partners' },
        { key: 'date', label: 'By Date' },
      ];

  const finTotals = financialOverview?.totals;
  const finBusinesses = (financialOverview?.businessBreakdown || []).filter(
    (biz) =>
      !filters.userId ||
      (biz.users || []).some(
        (u) =>
          u.userId === filters.userId &&
          (u.invested > 0 || u.received > 0 || u.profitShare > 0)
      )
  );
  const finUsers = financialOverview?.userFinancials || [];

  if (initialLoading) {
    return <LoadingView />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.topPanel}>
        <View style={styles.grandRow}>
          <View style={styles.grandLeft}>
            <Text style={styles.grandLabel}>Total Spent / Investment</Text>
            <Text style={styles.grandValue}>{formatCurrency(grandTotal)}</Text>
            {finTotals ? (
              <Text style={styles.grandSub}>
                Income: {formatCurrency(finTotals.totalIncome)} • Profit:{' '}
                {formatCurrency(finTotals.profit)}
              </Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={styles.pdfBtn}
            onPress={() => setPdfSheetVisible(true)}
            activeOpacity={0.75}
          >
            <Icon name="document-text-outline" size={17} color="#FFFFFF" />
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

        <View style={styles.tabRow}>
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
                onPress={() => setActiveTab(tab.key)}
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
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadSummaries(false);
              }}
            />
          }
        >
          {activeTab === 'business' ? (
            !finBusinesses.length && !businessBreakdown.length ? (
              <View style={styles.emptyBox}>
                <Icon name="pie-chart-outline" size={38} color={colors.textSecondary} />
                <Text style={styles.emptyText}>No records found for this selection.</Text>
              </View>
            ) : (
              finBusinesses.map((biz) => {
                const visibleUsers = (biz.users || []).filter((u) =>
                  filters.userId
                    ? u.userId === filters.userId
                    : u.invested > 0 || u.received > 0 || u.profitShare > 0
                );

                return (
                  <View key={biz.businessId} style={[styles.card, cardShadow]}>
                    <View style={styles.cardHeaderRow}>
                      <Icon name="business-outline" size={18} color={colors.primary} />
                      <Text style={styles.cardTitle}>{biz.businessName}</Text>
                    </View>

                    <View style={styles.metricsStrip}>
                      <View style={styles.metricPill}>
                        <Text style={styles.metricLabel}>Invested</Text>
                        <Text style={styles.metricVal}>
                          {formatCurrency(biz.totalExpense)}
                        </Text>
                      </View>
                      <View style={styles.metricPill}>
                        <Text style={styles.metricLabel}>Income</Text>
                        <Text style={[styles.metricVal, { color: colors.success }]}>
                          {formatCurrency(biz.totalIncome)}
                        </Text>
                      </View>
                      <View style={styles.metricPill}>
                        <Text style={styles.metricLabel}>
                          {biz.profit > 0 ? 'Profit' : 'Pending Cost'}
                        </Text>
                        <Text
                          style={[
                            styles.metricVal,
                            {
                              color:
                                biz.profit > 0 ? colors.success : colors.primary,
                            },
                          ]}
                        >
                          {formatCurrency(
                            biz.profit > 0 ? biz.profit : biz.remainingCost
                          )}
                        </Text>
                      </View>
                    </View>

                    {biz.profit > 0 ? (
                      <Text style={styles.profitNote}>
                        Profit divided equally: {formatCurrency(biz.profitPerUser)} / partner
                      </Text>
                    ) : null}

                    {biz.unassignedIncome > 0 ? (
                      <Text style={styles.unassignedNote}>
                        Pending Income Decision: {formatCurrency(biz.unassignedIncome)}
                      </Text>
                    ) : null}

                    <View style={styles.tableHeader}>
                      <Text style={styles.colHeader}>Partner</Text>
                      <Text style={styles.colHeader}>Inv / Rec / Pending</Text>
                    </View>

                    {visibleUsers.map((u) => (
                      <View key={u.userId} style={styles.tableRow}>
                        <View>
                          <Text style={styles.rowTextBold}>{u.userName}</Text>
                          {u.profitShare > 0 ? (
                            <Text style={styles.subText}>
                              +{formatCurrency(u.profitShare)} profit share
                            </Text>
                          ) : null}
                        </View>
                        <View style={styles.rightCol}>
                          <Text style={styles.rowText}>
                            {formatCurrency(u.invested)} / {formatCurrency(u.received)}
                          </Text>
                          <Text
                            style={[
                              styles.pendText,
                              {
                                color:
                                  u.pendingReceivable < 0
                                    ? colors.danger
                                    : u.pendingReceivable > 0
                                    ? colors.primary
                                    : colors.success,
                              },
                            ]}
                          >
                            {u.pendingReceivable < 0 ? 'Extra Taken' : 'Pending'}:{' '}
                            {formatCurrency(Math.abs(u.pendingReceivable))}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })
            )
          ) : null}

          {activeTab === 'user' ? (
            !finUsers.length && !userBreakdown.length ? (
              <View style={styles.emptyBox}>
                <Icon name="people-outline" size={38} color={colors.textSecondary} />
                <Text style={styles.emptyText}>No partner data found.</Text>
              </View>
            ) : (
              finUsers
                .filter((u) => !filters.userId || u.userId === filters.userId)
                .map((u) => (
                  <View key={u.userId} style={[styles.card, cardShadow]}>
                    <View style={styles.cardHeaderRow}>
                      <Icon
                        name="person-circle-outline"
                        size={20}
                        color={colors.primary}
                      />
                      <Text style={styles.cardTitle}>{u.userName}'s Account</Text>
                    </View>

                    <View style={styles.tableRow}>
                      <Text style={styles.rowText}>Total Invested (Expenses)</Text>
                      <Text style={styles.rowAmount}>
                        {formatCurrency(u.invested)}
                      </Text>
                    </View>
                    <View style={styles.tableRow}>
                      <Text style={styles.rowText}>Profit Share</Text>
                      <Text style={[styles.rowAmount, { color: colors.success }]}>
                        {formatCurrency(u.profitShare)}
                      </Text>
                    </View>
                    <View style={styles.tableRow}>
                      <Text style={styles.rowText}>Received from Income</Text>
                      <Text style={[styles.rowAmount, { color: colors.success }]}>
                        {formatCurrency(u.received)}
                      </Text>
                    </View>
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>
                        {u.pendingReceivable < 0
                          ? 'Extra Taken'
                          : 'Pending Receivable'}
                      </Text>
                      <Text
                        style={[
                          styles.totalAmount,
                          u.pendingReceivable < 0 && { color: colors.danger },
                        ]}
                      >
                        {formatCurrency(Math.abs(u.pendingReceivable))}
                      </Text>
                    </View>
                  </View>
                ))
            )
          ) : null}

          {activeTab === 'date' ? (
            <View style={[styles.card, cardShadow]}>
              <View style={styles.cardHeaderRow}>
                <Icon name="calendar-outline" size={18} color={colors.primary} />
                <Text style={styles.cardTitle}>Date-wise Expenses</Text>
              </View>

              {!dateBreakdown.length ? (
                <Text style={styles.emptyInline}>No date entries found.</Text>
              ) : (
                dateBreakdown.map((d) => (
                  <View key={d.date} style={styles.tableRow}>
                    <Text style={styles.rowText}>
                      {formatDisplayDate(d.date)} ({d.expenseCount} entries)
                    </Text>
                    <Text style={styles.rowAmount}>
                      {formatCurrency(d.totalAmount)}
                    </Text>
                  </View>
                ))
              )}
            </View>
          ) : null}

          {activeTab === 'usersDir' && isAdmin ? (
            <View style={[styles.card, cardShadow]}>
              <View style={styles.cardHeaderRow}>
                <Icon name="people-outline" size={18} color={colors.primary} />
                <Text style={styles.cardTitle}>
                  Registered Users ({usersList.length})
                </Text>
              </View>
              {usersList.map((u) => (
                <View key={u._id} style={styles.tableRow}>
                  <View>
                    <Text style={styles.rowText}>{u.name}</Text>
                    <Text style={styles.subText}>{u.email}</Text>
                  </View>
                  <Text style={styles.subText}>
                    Joined {formatDisplayDate(u.createdAt)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>

        {fetching ? <LoadingView overlay /> : null}
      </View>

      <FilterBottomSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        title="Filter Summaries"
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
        businesses={businesses}
        usersList={usersList}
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
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    marginBottom: 12,
  },
  grandLeft: {
    flex: 1,
    paddingRight: 8,
  },
  grandLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  grandValue: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 2,
  },
  grandSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    paddingHorizontal: 10,
    paddingVertical: 8,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 11,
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
    paddingVertical: 9,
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
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  listArea: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 7,
  },
  metricsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  metricPill: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  metricVal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  profitNote: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.success,
    marginBottom: 8,
  },
  unassignedNote: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.warning,
    marginBottom: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  colHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowText: {
    fontSize: 14,
    color: colors.text,
  },
  rowTextBold: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  pendText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  subText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  rowAmount: {
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.text,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 2,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 42,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 10,
    fontSize: 14,
  },
  emptyInline: {
    textAlign: 'center',
    color: colors.textSecondary,
    paddingVertical: 14,
  },
});
