import React, { createContext, useContext, useState, useEffect } from 'react';
import { autoLogin, getMe, hasToken, logout as logoutFn, User } from '@/lib/auth';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 앱 시작시 자동 로그인 시도
    checkAndLogin();
  }, []);

  const checkAndLogin = async () => {
    try {
      const hasStoredToken = await hasToken();
      
      if (hasStoredToken) {
        // 토큰이 있으면 사용자 정보 가져오기
        console.log('→ Fetching user info with existing token...');
        try {
          const userData = await getMe();
          setUser(userData);
          console.log('✓ User info loaded:', userData.username);
          return;
        } catch (error) {
          // 토큰이 만료되었거나 유효하지 않으면 새로 로그인
          console.log('✗ Token invalid, creating new session...');
        }
      }
      
      // 토큰이 없거나 유효하지 않으면 자동 로그인
      console.log('→ Auto login...');
      const response = await autoLogin();
      setUser(response.user);
      console.log('✓ Auto login successful:', response.user.username);
    } catch (error) {
      console.error('✗ Auto login failed:', error);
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
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await logoutFn();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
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
