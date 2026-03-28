import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

export interface User {
  id: number;
  username: string;
  email?: string;
  emailVerified?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// 자동 로그인 (새 계정 생성)
export const autoLogin = async (): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>('/auth/enter');
  
  await AsyncStorage.setItem('accessToken', data.accessToken);
  await AsyncStorage.setItem('refreshToken', data.refreshToken);
  
  console.log('✓ Token saved:', data.accessToken.substring(0, 20) + '...');
  
  return data;
};

// 현재 사용자 정보 가져오기
export const getMe = async (): Promise<User> => {
  const { data } = await api.get<User>('/auth/me');
  return data;
};

// 현재 저장된 토큰 확인
export const hasToken = async (): Promise<boolean> => {
  const token = await AsyncStorage.getItem('accessToken');
  console.log('Token exists:', !!token);
  return !!token;
};

// 로그아웃
export const logout = async (): Promise<void> => {
  await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
  console.log('✓ Token removed');
};

// 계정 삭제
export const deleteAccount = async (): Promise<void> => {
  await api.delete('/auth/me');
  await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
  console.log('✓ Account deleted');
};

// 이메일로 인증 코드 전송 (계정 생성 또는 로그인용)
export const sendEmailCode = async (email: string): Promise<void> => {
  await api.post('/auth/send-email-code', { email });
};

// 이메일 + 코드 검증 후 로그인 (계정 없으면 생성)
export const verifyAndLogin = async (email: string, code: string): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>('/auth/verify-and-login', { email, code });
  
  await AsyncStorage.setItem('accessToken', data.accessToken);
  await AsyncStorage.setItem('refreshToken', data.refreshToken);
  
  console.log('✓ Logged in with email:', email);
  
  return data;
};
