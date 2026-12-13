import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';

import { useAuth } from '../context/AuthContext';
import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import DashboardScreen from '../screens/DashboardScreen';
import MyBusinessesScreen from '../screens/MyBusinessesScreen';
import AddEditBusinessScreen from '../screens/AddEditBusinessScreen';
import ExpenseNamesScreen from '../screens/ExpenseNamesScreen';
import AddExpenseScreen from '../screens/AddExpenseScreen';
import ExpenseHistoryScreen from '../screens/ExpenseHistoryScreen';
import AddIncomeScreen from '../screens/AddIncomeScreen';
import IncomeHistoryScreen from '../screens/IncomeHistoryScreen';
import BusinessSummaryScreen from '../screens/BusinessSummaryScreen';
import AuditHistoryScreen from '../screens/AuditHistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../utils/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  DashboardTab: ['home', 'home-outline'],
  AddExpenseTab: ['add-circle', 'add-circle-outline'],
  HistoryTab: ['receipt', 'receipt-outline'],
  SummaryTab: ['pie-chart', 'pie-chart-outline'],
  AuditTab: ['time', 'time-outline'],
};

function renderProfileHeaderRight(navigation) {
  return (
    <TouchableOpacity
      onPress={() => navigation.navigate('Profile')}
      style={styles.headerProfileBtn}
      hitSlop={8}
    >
      <Icon name="person-circle-outline" size={27} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

function getTabIcon(routeName, focused, color, size) {
  const pair = TAB_ICONS[routeName] || ['ellipse', 'ellipse-outline'];
  return <Icon name={focused ? pair[0] : pair[1]} size={size} color={color} />;
}

function MainTabs({ navigation }) {
  const { isAdmin } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        headerRight: () => renderProfileHeaderRight(navigation),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          height: 56 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 5,
          borderTopColor: colors.divider,
          backgroundColor: colors.surface,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) =>
          getTabIcon(route.name, focused, color, size),
      })}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Home',
        }}
      />

      {!isAdmin ? (
        <Tab.Screen
          name="AddExpenseTab"
          component={AddExpenseScreen}
          options={{
            title: 'Add Expense',
            tabBarLabel: 'Add',
          }}
        />
      ) : null}

      <Tab.Screen
        name="HistoryTab"
        component={ExpenseHistoryScreen}
        options={{
          title: 'Expense History',
          tabBarLabel: 'History',
        }}
      />

      <Tab.Screen
        name="SummaryTab"
        component={BusinessSummaryScreen}
        options={{
          title: 'Business Summary',
          tabBarLabel: 'Summary',
        }}
      />

      <Tab.Screen
        name="AuditTab"
        component={AuditHistoryScreen}
        options={{
          title: 'Audit History',
          tabBarLabel: 'Audit',
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, initializing } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashDone(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  if (initializing || !splashDone) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {user ? (
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          }}
        >
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="MyBusinesses"
            component={MyBusinessesScreen}
            options={{ title: 'Businesses' }}
          />
          <Stack.Screen
            name="AddEditBusiness"
            component={AddEditBusinessScreen}
            options={{ title: 'Add Business' }}
          />
          <Stack.Screen
            name="ExpenseNames"
            component={ExpenseNamesScreen}
            options={{ title: 'Expense Names' }}
          />
          <Stack.Screen
            name="EditExpense"
            component={AddExpenseScreen}
            options={{ title: 'Edit Expense' }}
          />
          <Stack.Screen
            name="AddIncome"
            component={AddIncomeScreen}
            options={{ title: 'Add Income' }}
          />
          <Stack.Screen
            name="IncomeHistory"
            component={IncomeHistoryScreen}
            options={{ title: 'Income History' }}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: 'Profile & Account' }}
          />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          }}
        >
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ title: 'Sign In' }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Create Account' }}
          />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  headerProfileBtn: {
    marginRight: 14,
    padding: 2,
  },
});
