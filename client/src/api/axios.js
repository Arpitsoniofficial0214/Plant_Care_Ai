import axios from 'axios';

const TOKEN_KEY = 'plantcare_token';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMsg = error.response?.data?.error || error.response?.data?.message;
    const err = new Error(serverMsg || error.message || 'Request failed');
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

export { TOKEN_KEY };
export default axiosInstance;
