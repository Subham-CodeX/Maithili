import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api/v1",

  withCredentials: true,

  timeout: 15000,

  headers: {
    "Content-Type": "application/json",
  },
});

export const checkServerHealth = async () => {
  const response = await api.get("/health");

  return response.data;
};

export default api;