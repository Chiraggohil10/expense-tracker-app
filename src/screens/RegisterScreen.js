import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import KeyboardScreen from '../components/KeyboardScreen';
import FormInput from '../components/FormInput';
import ActionButton from '../components/ActionButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password) {
      showToast('Full Name, Email, and Password are required.', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }

    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      showToast('Account created! Please sign in.', 'success');
      navigation.navigate('Login', { email: email.trim() });
    } catch (error) {
      showToast(getErrorMessage(error, 'Registration failed'), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardScreen contentContainerStyle={styles.container}>
      <View style={[styles.card, cardShadow]}>
        <View style={styles.headerRow}>
          <Icon name="person-add-outline" size={24} color={colors.primary} />
          <Text style={styles.title}>Create Account</Text>
        </View>
        <Text style={styles.subtitle}>
          Register to manage businesses and record expenses
        </Text>

        <FormInput
          label="Full Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Chirag"
          iconName="person-outline"
        />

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
          placeholder="Minimum 6 characters"
          secureTextEntry
          autoCapitalize="none"
          iconName="lock-closed-outline"
        />

        <ActionButton
          title="Register"
          iconName="checkmark-circle-outline"
          onPress={handleRegister}
          loading={loading}
          style={styles.btn}
        />

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.linkText}>
            Already registered? <Text style={styles.linkBold}>Sign In</Text>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 18,
  },
  btn: {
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
