import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import KeyboardScreen from '../components/KeyboardScreen';
import FormInput from '../components/FormInput';
import ActionButton from '../components/ActionButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

const logoImg = require('../assets/logo.png');

export default function LoginScreen({ navigation, route }) {
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState(route?.params?.email || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (route?.params?.email) {
      setEmail(route.params.email);
    }
  }, [route?.params?.email]);

  async function handleLogin() {
    if (!email.trim() || !password) {
      showToast('Please enter email and password.', 'error');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Invalid credentials'), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardScreen contentContainerStyle={styles.container}>
      <View style={styles.brandBox}>
        <Image source={logoImg} style={styles.brandLogo} resizeMode="contain" />
        <Text style={styles.brandTitle}>Business Expense Tracker</Text>
        <Text style={styles.brandSub}>
          Simple, shared tracking for your businesses
        </Text>
      </View>

      <View style={[styles.card, cardShadow]}>
        <Text style={styles.cardHeading}>Sign In</Text>

        <FormInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          iconName="mail-outline"
        />

        <FormInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter password"
          secureTextEntry
          autoCapitalize="none"
          iconName="lock-closed-outline"
        />

        <ActionButton
          title="Login"
          iconName="log-in-outline"
          onPress={handleLogin}
          loading={loading}
          style={styles.loginBtn}
        />

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.linkText}>
            New here? <Text style={styles.linkBold}>Create an account</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    padding: 20,
  },
  brandBox: {
    alignItems: 'center',
    marginBottom: 22,
  },
  brandLogo: {
    width: 84,
    height: 84,
    borderRadius: 18,
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.text,
  },
  brandSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  cardHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  loginBtn: {
    marginTop: 4,
  },
  linkRow: {
    marginTop: 18,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  linkBold: {
    color: colors.primaryAccent,
    fontWeight: '700',
  },
});
