import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { adminApi, reportApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import SearchableSelect from '../components/SearchableSelect';
import LoadingView from '../components/LoadingView';
import {
  formatCurrency,
  formatDisplayDate,
  getErrorMessage,
} from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function DashboardScreen({ navigation }) {
  const { user, isAdmin } = useAuth();
  const {
    businesses,
    selectedBusinessId,
    setSelectedBusinessId,
    hasMultipleBusinesses,
    refreshBusinesses,
  } = useBusiness();
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [adminUserCount, setAdminUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);

  const loadDashboard = useCallback(
    async (showOverlay = false) => {
      if (showOverlay) {
        setSwitching(true);
      }
      try {
        const params = selectedBusinessId
          ? { businessId: selectedBusinessId }
          : undefined;
        const res = await reportApi.dashboard(params);
        setDashboard(res.dashboard);

        if (isAdmin) {
          const usersRes = await adminApi.users();
          setAdminUserCount(usersRes.users?.length || 0);
        }
      } catch (error) {
        if (error?.response?.status === 404 && selectedBusinessId) {
          setSelectedBusinessId('');
          refreshBusinesses();
          return;
        }
        showToast(getErrorMessage(error, 'Failed to load dashboard'), 'error');
      } finally {
        setLoading(false);
        hasLoadedRef.current = true;
        setSwitching(false);
        setRefreshing(false);
      }
    },
    [isAdmin, selectedBusinessId, setSelectedBusinessId, refreshBusinesses, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      refreshBusinesses();
    }, [refreshBusinesses])
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(hasLoadedRef.current);
    }, [loadDashboard])
  );

  const businessOptions = useMemo(
    () => businesses.map((b) => ({ label: b.name, value: b._id })),
    [businesses]
  );

  if (loading && !dashboard) {
    return <LoadingView />;
  }

  const profitVal = dashboard?.profit ?? 0;
  const unassignedVal = dashboard?.unassignedIncome ?? 0;
  const myPending = dashboard?.myPendingReceivable ?? 0;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              refreshBusinesses();
              loadDashboard(false);
            }}
          />
        }
      >
        <View style={styles.greetingRow}>
          <View style={styles.greetingTextCol}>
            <Text style={styles.greeting} numberOfLines={1}>
              Hello, {user?.name}
            </Text>
            <Text style={styles.roleTag}>
              {isAdmin ? 'Master Admin Overview' : 'Investment, Income & Profit'}
            </Text>
          </View>

          {hasMultipleBusinesses ? (
            <SearchableSelect
              label="Select Business"
              compact
              items={businessOptions}
              selectedValue={selectedBusinessId}
              onSelect={setSelectedBusinessId}
              allowAllOption
              allLabel="All"
              searchable={false}
              iconName="briefcase-outline"
              itemIconName="business-outline"
            />
          ) : null}
        </View>

        <View style={styles.cardGrid}>
          <View style={[styles.statCard, cardShadow]}>
            <View style={styles.statIconWrap}>
              <Icon name="receipt-outline" size={18} color={colors.primaryAccent} />
            </View>
            <Text style={styles.statLabel}>Total Spent (Investment)</Text>
            <Text style={styles.statValue}>
              {formatCurrency(dashboard?.totalAmountSpent ?? 0)}
            </Text>
            <Text style={styles.statSub}>
              {dashboard?.totalExpenses ?? 0} expense(s)
            </Text>
          </View>

          <View style={[styles.statCard, cardShadow]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.warningLight }]}>
              <Icon
                name={isAdmin ? 'people-outline' : 'person-outline'}
                size={18}
                color={colors.warning}
              />
            </View>
            <Text style={styles.statLabel}>
              {isAdmin ? 'Registered Users' : 'My Added Expenses'}
            </Text>
            <Text style={styles.statValue}>
              {isAdmin
                ? adminUserCount
                : formatCurrency(dashboard?.myAddedExpenses?.amount ?? 0)}
            </Text>
            {!isAdmin ? (
              <Text style={styles.statSub}>
                {dashboard?.myAddedExpenses?.count ?? 0} entries
              </Text>
            ) : (
              <Text style={styles.statSub}>
                {dashboard?.totalBusinesses ?? 0} business(es)
              </Text>
            )}
          </View>

          <View style={[styles.statCard, cardShadow]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.successLight }]}>
              <Icon name="trending-up-outline" size={18} color={colors.success} />
            </View>
            <Text style={styles.statLabel}>Total Income</Text>
            <Text style={[styles.statValue, { color: colors.success }]}>
              {formatCurrency(dashboard?.totalIncome ?? 0)}
            </Text>
            <Text style={styles.statSub}>
              {unassignedVal > 0
                ? `${formatCurrency(unassignedVal)} pending assign`
                : `${dashboard?.totalIncomesCount ?? 0} entries`}
            </Text>
          </View>

          <View style={[styles.statCard, cardShadow]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.successLight }]}>
              <Icon name="wallet-outline" size={18} color={colors.success} />
            </View>
            <Text style={styles.statLabel}>Received from Income</Text>
            <Text style={styles.statValue}>
              {formatCurrency(dashboard?.myReceivedIncome ?? 0)}
            </Text>
            <Text style={styles.statSub}>
              {isAdmin ? 'Assigned income' : 'Taken by me'}
            </Text>
          </View>

          <View style={[styles.statCard, cardShadow]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.primaryLight }]}>
              <Icon name="hourglass-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.statLabel}>
              {myPending < 0 ? 'Extra Taken' : 'Pending Receivable'}
            </Text>
            <Text
              style={[
                styles.statValue,
                {
                  color:
                    myPending < 0
                      ? colors.danger
                      : myPending > 0
                      ? colors.primary
                      : colors.success,
                },
              ]}
            >
              {formatCurrency(Math.abs(myPending))}
            </Text>
            <Text style={styles.statSub}>
              {isAdmin ? 'Across all partners' : 'From business'}
            </Text>
          </View>

          <View style={[styles.statCard, cardShadow]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.successLight }]}>
              <Icon name="ribbon-outline" size={18} color={colors.success} />
            </View>
            <Text style={styles.statLabel}>Net Profit</Text>
            <Text
              style={[
                styles.statValue,
                { color: profitVal > 0 ? colors.success : colors.text },
              ]}
            >
              {formatCurrency(profitVal)}
            </Text>
            <Text style={styles.statSub}>
              {profitVal > 0
                ? `${formatCurrency(dashboard?.profitPerUser ?? 0)} / user`
                : 'Recovering investment'}
            </Text>
          </View>
        </View>

        {!isAdmin ? (
          <>
            <View style={styles.quickActions}>
              <TouchableOpacity
                style={[styles.quickBtn, styles.quickBtnPrimary, cardShadow]}
                onPress={() => navigation.navigate('AddExpenseTab')}
                activeOpacity={0.75}
              >
                <Icon name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text style={[styles.quickBtnText, styles.quickBtnPrimaryText]}>
                  Add Expense
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickBtn, styles.quickBtnIncome, cardShadow]}
                onPress={() => navigation.navigate('AddIncome')}
                activeOpacity={0.75}
              >
                <Icon name="trending-up-outline" size={18} color="#FFFFFF" />
                <Text style={[styles.quickBtnText, styles.quickBtnPrimaryText]}>
                  Add Income
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.quickActions}>
              <TouchableOpacity
                style={[styles.quickBtn, cardShadow]}
                onPress={() => navigation.navigate('MyBusinesses')}
                activeOpacity={0.75}
              >
                <Icon name="briefcase-outline" size={17} color={colors.primary} />
                <Text style={styles.quickBtnText}>Businesses</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickBtn, cardShadow]}
                onPress={() => navigation.navigate('ExpenseNames')}
                activeOpacity={0.75}
              >
                <Icon name="pricetags-outline" size={17} color={colors.primary} />
                <Text style={styles.quickBtnText}>Categories</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickBtn, cardShadow]}
                onPress={() => navigation.navigate('IncomeHistory')}
                activeOpacity={0.75}
              >
                <Icon name="wallet-outline" size={17} color={colors.primary} />
                <Text style={styles.quickBtnText}>Incomes</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={[styles.quickBtn, cardShadow]}
              onPress={() => navigation.navigate('IncomeHistory')}
              activeOpacity={0.75}
            >
              <Icon name="wallet-outline" size={18} color={colors.primary} />
              <Text style={styles.quickBtnText}>View All Incomes</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.section, cardShadow]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Icon name="business-outline" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Business-wise Breakdown</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('SummaryTab')}>
              <Text style={styles.viewAll}>Summary</Text>
            </TouchableOpacity>
          </View>

          {!dashboard?.businessTotals?.length ? (
            <Text style={styles.emptyText}>No businesses recorded yet.</Text>
          ) : (
            dashboard.businessTotals.map((item) => (
              <View key={item.businessId} style={styles.bizBlock}>
                <View style={styles.bizHeader}>
                  <Text style={styles.rowTitle}>{item.businessName}</Text>
                  <Text style={styles.bizProfitTag}>
                    {item.profit > 0
                      ? `Profit: ${formatCurrency(item.profit)}`
                      : `Pending Cost: ${formatCurrency(item.remainingCost)}`}
                  </Text>
                </View>

                <View style={styles.bizMetricsRow}>
                  <Text style={styles.bizMetricText}>
                    Invested: {formatCurrency(item.totalAmount)}
                  </Text>
                  <Text style={styles.bizMetricText}>
                    Income: {formatCurrency(item.totalIncome)}
                  </Text>
                  {item.profit > 0 ? (
                    <Text style={styles.bizMetricProfit}>
                      Share/user: {formatCurrency(item.profitPerUser)}
                    </Text>
                  ) : null}
                </View>

                {(item.users || [])
                  .filter(
                    (u) =>
                      u.invested > 0 ||
                      u.received > 0 ||
                      u.profitShare > 0
                  )
                  .map((u) => (
                    <View key={u.userId} style={styles.partnerRow}>
                      <Text style={styles.partnerName}>{u.userName}</Text>
                      <Text style={styles.partnerMeta}>
                        Inv {formatCurrency(u.invested)} • Rec{' '}
                        {formatCurrency(u.received)} •{' '}
                        {u.pendingReceivable < 0 ? 'Extra ' : 'Pend '}
                        <Text
                          style={[
                            styles.partnerPend,
                            u.pendingReceivable < 0
                              ? { color: colors.danger }
                              : u.pendingReceivable > 0
                              ? styles.pendPositive
                              : styles.pendSettled,
                          ]}
                        >
                          {formatCurrency(Math.abs(u.pendingReceivable))}
                        </Text>
                      </Text>
                    </View>
                  ))}
              </View>
            ))
          )}
        </View>

        <View style={[styles.section, cardShadow]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Icon name="trending-up-outline" size={18} color={colors.success} />
              <Text style={styles.sectionTitle}>Recent Incomes</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('IncomeHistory')}>
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>

          {!dashboard?.recentIncomes?.length ? (
            <Text style={styles.emptyText}>No income entries yet.</Text>
          ) : (
            dashboard.recentIncomes.map((inc) => {
              const isPending = inc.allocationType === 'PENDING';
              const takenText = isPending
                ? 'Pending Decision'
                : (inc.allocations || [])
                    .map((a) => `${a.userName}: ${formatCurrency(a.amount)}`)
                    .join(', ');

              return (
                <View key={inc._id} style={styles.rowItem}>
                  <View style={styles.flexOne}>
                    <Text style={styles.rowTitle}>{inc.note || 'Income'}</Text>
                    <Text style={styles.rowSub}>
                      {formatDisplayDate(inc.createdAt)} •{' '}
                      {inc.businessId?.name || 'Business'} • {takenText}
                    </Text>
                  </View>
                  <Text style={[styles.rowAmount, { color: colors.success }]}>
                    +{formatCurrency(inc.amount)}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        <View style={[styles.section, cardShadow]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Icon name="time-outline" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Recent Expenses</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('HistoryTab')}>
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>

          {!dashboard?.recentExpenses?.length ? (
            <Text style={styles.emptyText}>No recent expenses.</Text>
          ) : (
            dashboard.recentExpenses.map((exp) => (
              <View key={exp._id} style={styles.rowItem}>
                <View style={styles.flexOne}>
                  <Text style={styles.rowTitle}>{exp.expenseName}</Text>
                  <Text style={styles.rowSub}>
                    {formatDisplayDate(exp.createdAt)} •{' '}
                    {exp.businessId?.name || 'Business'} •{' '}
                    {exp.addedBy?.name || 'User'}
                  </Text>
                </View>
                <Text style={styles.rowAmount}>{formatCurrency(exp.amount)}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {switching ? <LoadingView overlay /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  greetingTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  roleTag: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statCard: {
    width: '48.5%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 13,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  statIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 7,
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  statSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 3,
  },
  quickBtnPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  quickBtnIncome: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginLeft: 5,
  },
  quickBtnPrimaryText: {
    color: '#FFFFFF',
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 15,
    marginTop: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 7,
  },
  viewAll: {
    fontSize: 13,
    color: colors.primaryAccent,
    fontWeight: '600',
  },
  bizBlock: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    marginTop: 6,
  },
  bizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bizProfitTag: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  bizMetricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
    marginBottom: 6,
  },
  bizMetricText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginRight: 12,
  },
  bizMetricProfit: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
  },
  partnerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 4,
  },
  partnerName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.text,
  },
  partnerMeta: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  partnerPend: {
    fontWeight: '700',
  },
  pendPositive: {
    color: colors.primary,
  },
  pendSettled: {
    color: colors.success,
  },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  flexOne: {
    flex: 1,
    paddingRight: 10,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.text,
  },
  rowSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    paddingVertical: 8,
  },
});
