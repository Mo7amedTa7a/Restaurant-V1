import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function resolveMediaUrl(url = "") {
  return String(url || "").trim();
}

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("fomo_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("fomo_token")) {
      localStorage.removeItem("fomo_token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  },
);

export const getErrorMessage = (
  error,
  fallback = "حصل خطأ غير متوقع، جرّب تاني.",
) =>
  error?.response?.data?.message ||
  (error?.code === "ERR_NETWORK"
    ? "تعذّر الاتصال بالسيرفر، تأكد إن سيرفر الباك إند شغّال."
    : error?.message) ||
  fallback;

export default apiClient;
