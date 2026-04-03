import axios from 'axios';
import { API_URL } from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'bypass-tunnel-reminder': 'true',
  },
});

// Attach JWT token automatically
client.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default client;
