import React, { useCallback, useState } from 'react';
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
import { useToast } from '../context/ToastContext';
import LoadingView from '../components/LoadingView';
import {
  formatCurrency,
  formatDisplayDate,
  getErrorMessage,
} from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function DashboardScreen({ navigation }) {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [adminUserCount, setAdminUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await reportApi.dashboard();
      setDashboard(res.dashboard);

      if (isAdmin) {
        const usersRes = await adminApi.users();
        setAdminUserCount(usersRes.users?.length || 0);
      }
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to load dashboard'), 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  if (loading && !dashboard) {
    return <LoadingView />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadDashboard();
          }}
        />
      }
    >
      <View style={styles.greetingBox}>
        <Text style={styles.greeting}>Hello, {user?.name}</Text>
        <Text style={styles.roleTag}>
          {isAdmin ? 'Master Admin Overview' : 'Business Expense Overview'}
        </Text>
      </View>

      <View style={styles.cardGrid}>
        <View style={[styles.statCard, cardShadow]}>
          <View style={styles.statIconWrap}>
            <Icon name="briefcase-outline" size={18} color={colors.primaryAccent} />
          </View>
          <Text style={styles.statLabel}>Total Businesses</Text>
          <Text style={styles.statValue}>{dashboard?.totalBusinesses ?? 0}</Text>
        </View>

        <View style={[styles.statCard, cardShadow]}>
          <View style={styles.statIconWrap}>
            <Icon name="receipt-outline" size={18} color={colors.primaryAccent} />
          </View>
          <Text style={styles.statLabel}>Total Expenses</Text>
          <Text style={styles.statValue}>{dashboard?.totalExpenses ?? 0}</Text>
        </View>

        <View style={[styles.statCard, cardShadow]}>
          <View style={[styles.statIconWrap, { backgroundColor: colors.successLight }]}>
            <Icon name="cash-outline" size={18} color={colors.success} />
          </View>
          <Text style={styles.statLabel}>Total Spent</Text>
          <Text style={styles.statValue}>
            {formatCurrency(dashboard?.totalAmountSpent ?? 0)}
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
            {isAdmin ? 'Registered Users' : 'My Added'}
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
          ) : null}
        </View>
      </View>

      {!isAdmin ? (
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickBtn, cardShadow]}
            onPress={() => navigation.navigate('MyBusinesses')}
            activeOpacity={0.75}
          >
            <Icon name="briefcase-outline" size={18} color={colors.primary} />
            <Text style={styles.quickBtnText}>Businesses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickBtn, cardShadow]}
            onPress={() => navigation.navigate('ExpenseNames')}
            activeOpacity={0.75}
          >
            <Icon name="pricetags-outline" size={18} color={colors.primary} />
            <Text style={styles.quickBtnText}>Categories</Text>
          </TouchableOpacity>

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
        </View>
      ) : null}

      <View style={[styles.section, cardShadow]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Icon name="business-outline" size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>Business-wise Totals</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('SummaryTab')}>
            <Text style={styles.viewAll}>Summary</Text>
          </TouchableOpacity>
        </View>

        {!dashboard?.businessTotals?.length ? (
          <Text style={styles.emptyText}>No business expenses recorded yet.</Text>
        ) : (
          dashboard.businessTotals.map((item) => (
            <View key={item.businessId} style={styles.rowItem}>
              <View style={styles.flexOne}>
                <Text style={styles.rowTitle}>{item.businessName}</Text>
                <Text style={styles.rowSub}>{item.expenseCount} expense(s)</Text>
              </View>
              <Text style={styles.rowAmount}>{formatCurrency(item.totalAmount)}</Text>
            </View>
          ))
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
                  {formatDisplayDate(exp.createdAt)} • {exp.businessId?.name || 'Business'} •{' '}
                  {exp.addedBy?.name || 'User'}
                </Text>
              </View>
              <Text style={styles.rowAmount}>{formatCurrency(exp.amount)}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  greetingBox: {
    marginBottom: 14,
  },
  greeting: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.text,
  },
  roleTag: {
    fontSize: 13,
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
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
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
    marginBottom: 16,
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
    marginBottom: 14,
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
