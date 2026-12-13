import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../api/endpoints';
import { TOKEN_STORAGE_KEY, setUnauthorizedHandler } from '../api/client';

const USER_STORAGE_KEY = '@expense_tracker_user';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const [savedToken, savedUserJson] = await Promise.all([
          AsyncStorage.getItem(TOKEN_STORAGE_KEY),
          AsyncStorage.getItem(USER_STORAGE_KEY),
        ]);

        if (savedToken && savedUserJson && mounted) {
          try {
            const parsedUser = JSON.parse(savedUserJson);
            setToken(savedToken);
            setUser(parsedUser);
          } catch {
            await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
            return;
          }

          if (mounted) {
            setInitializing(false);
          }

          // Refresh profile in the background so cold server starts do not block startup.
          try {
            const me = await authApi.me();
            if (mounted && me?.user) {
              setUser(me.user);
              await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(me.user));
            }
          } catch {
            // Keep cached user if offline; 401 is handled by interceptor
          }
          return;
        }
      } finally {
        if (mounted) {
          setInitializing(false);
        }
      }
    }

    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password });
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    return authApi.register({ name, email, password });
  }, []);

  const value = {
    user,
    token,
    initializing,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
