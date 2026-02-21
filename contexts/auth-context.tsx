import React, { createContext, useContext, useState, useEffect } from 'react';
import { autoLogin, getMe, hasToken, logout as logoutFn, User } from '@/lib/auth';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 앱 시작시 토큰 체크
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const hasStoredToken = await hasToken();
      
      if (hasStoredToken) {
        console.log('→ Fetching user info with existing token...');
        try {
          const userData = await getMe();
          setUser(userData);
          console.log('✓ User info loaded:', userData.username);
        } catch (error) {
          console.log('✗ Token invalid, need to login');
          await logoutFn(); // 유효하지 않은 토큰 제거
        }
      } else {
        console.log('→ No token found, need to login');
      }
    } catch (error) {
      console.error('✗ Auth check failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async () => {
    setIsLoading(true);
    try {
      const response = await autoLogin();
      setUser(response.user);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await logoutFn();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      isAuthenticated: !!user,
      login, 
      logout,
      setUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
