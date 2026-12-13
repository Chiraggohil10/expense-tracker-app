import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors } from '../utils/theme';

const logoImg = require('../assets/logo.png');

export default function SplashScreen() {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.centerBox, { opacity: fadeAnim }]}>
        <Image source={logoImg} style={styles.logo} resizeMode="contain" />
      </Animated.View>

      <View
        style={[
          styles.bottomBox,
          { bottom: Math.max(insets.bottom + 26, 32) },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Made by Chirag Gohil</Text>
          <Icon name="heart" size={16} color="#DC2626" style={styles.heartIcon} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  logo: {
    width: 156,
    height: 156,
    borderRadius: 32,
  },
  bottomBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.2,
  },
  heartIcon: {
    marginLeft: 6,
  },
});
