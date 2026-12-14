import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const api = axios.create({ baseURL: API_URL, timeout: 20000 });

// The auth provider registers how to build auth headers (Clerk bearer token or demo header).
let headerProvider = async () => ({});
export const setHeaderProvider = (fn) => { headerProvider = fn; };

api.interceptors.request.use(async (config) => {
  Object.assign(config.headers, await headerProvider());
  return config;
});

export const errorMessage = (e) => e?.response?.data?.error?.message || e?.message || 'Something went wrong';
export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
