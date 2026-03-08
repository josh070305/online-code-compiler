import axios from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "./tokenStore";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

let refreshingPromise = null;

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (!error.response || error.response.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (!refreshingPromise) {
      refreshingPromise = api.post("/auth/refresh");
    }

    try {
      const res = await refreshingPromise;
      setAccessToken(res.data.accessToken);
      original._retry = true;
      original.headers.Authorization = `Bearer ${res.data.accessToken}`;
      return api(original);
    } catch (refreshErr) {
      clearAccessToken();
      return Promise.reject(refreshErr);
    } finally {
      refreshingPromise = null;
    }
  }
);

export default api;
