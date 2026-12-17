// services/api.js
import { enqueue, flushOutbox, newClientId } from "../../utils/outbox";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Functional API service
const ApiService = () => {
  
// --- inside api.js ---
const request = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = localStorage.getItem("token");

  const config = {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  };

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    // console.log(`Making request to ${endpoint} with token`);
  } else {
    // console.log(`Making request to ${endpoint} without token`);
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Session expired/invalid on an authenticated call: log out, go to login.
      if (response.status === 401 && token && !endpoint.startsWith("/auth/login")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        if (window.location.pathname !== "/login") window.location.href = "/login";
      }
      console.error("API Request Failed:", data.message || response.statusText);
      return {
        success: false,
        status: response.status,
        code: data.code,
        message: data.message || "Something went wrong.",
      };
    }

    return { success: true, ...data };
  } catch (error) {
    console.error("API Error:", error.message);
    return {
      success: false,
      status: 0,
      code: "NETWORK_ERROR",
      message: "Network error. Please try again later.",
    };
  }
};

  const register = async (userData) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(userData) });

  const login = async (credentials) => {
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });

    if (data.token) {
      localStorage.setItem("token", data.token);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    }

    return data;
  };

  const googleLogin = async (credential) => {
    const data = await request("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });
    if (data.token) {
      localStorage.setItem("token", data.token);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    }
    return data;
  };

  const getCurrentUser = async () => request("/auth/me");

  const resendVerification = async (email) =>
    request("/auth/resend-verification", { method: "POST", body: JSON.stringify({ email }) });

  const forgotPassword = async (email) =>
    request("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });

  const resetPassword = async (token, password) =>
    request(`/auth/reset-password/${token}`, { method: "POST", body: JSON.stringify({ password }) });

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Cached API responses belong to this user; drop them on logout.
    if (typeof caches !== "undefined") caches.delete("spendora-api").catch(() => {});
  };
  // Add with offline queue: every entry carries a clientId (server dedupes
  // on it). Offline / network failure queues to the outbox and returns a
  // pending record so the UI can show it immediately.
  const addTransaction = async (type, endpoint, data) => {
    const payload = { ...data, clientId: data.clientId || newClientId() };
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueue({ type, payload, clientId: payload.clientId });
      return { success: true, queued: true, data: { ...payload, _id: payload.clientId, type, pending: true } };
    }
    const result = await request(endpoint, { method: "POST", body: JSON.stringify(payload) });
    if (!result.success && result.code === "NETWORK_ERROR") {
      enqueue({ type, payload, clientId: payload.clientId });
      return { success: true, queued: true, data: { ...payload, _id: payload.clientId, type, pending: true } };
    }
    return result;
  };

  // Send queued offline entries in order; stops on 401/failure, keeps queue.
  const syncOutbox = () =>
    flushOutbox((item) =>
      request(item.type === "income" ? "/income" : "/expenses", {
        method: "POST",
        body: JSON.stringify({ ...item.payload, clientId: item.clientId }),
      })
    );

  const addIncome = async (incomeData) => addTransaction("income", "/income", incomeData);

  const getIncomes = async () => request("/income");

  const updateIncome = async (id, incomeData) =>
    request(`/income/${id}`, { method: "PUT", body: JSON.stringify(incomeData) });

  const deleteIncome = async (id) => request(`/income/${id}`, { method: "DELETE" });

  const addExpense = async (expenseData) => addTransaction("expense", "/expenses", expenseData);

  const getExpenses = async () => request("/expenses");

  const updateExpense = async (id, expenseData) =>
    request(`/expenses/${id}`, { method: "PUT", body: JSON.stringify(expenseData) });

  const deleteExpense = async (id) => request(`/expenses/${id}`, { method: "DELETE" });

  const addGoal = async (goalData) =>
    request("/goals/add", { method: "POST", body: JSON.stringify(goalData) });

  const getGoals = async () => request("/goals");

  const addSavingToGoal = async (goalId, amount) =>
    request("/goals/add-saving", {
      method: "POST",
      body: JSON.stringify({ goalId, amount }),
    });

  const updateGoal = async (id, goalData) =>
    request(`/goals/${id}`, { method: "PUT", body: JSON.stringify(goalData) });

  const deleteGoal = async (id) => request(`/goals/${id}`, { method: "DELETE" });

  const getSummary = async (type, year) => {
    const token = localStorage.getItem("token");
    const endpoint =
      type === "monthly"
        ? `/summary/monthly${year ? `?year=${year}` : ""}`
        : "/summary/yearly";

    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
      throw new Error("Session expired. Please log in again.");
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "Failed to fetch summary data");
    }

    return res.json(); 
  };

  const isAuthenticated = () => !!localStorage.getItem("token");
  const getToken = () => localStorage.getItem("token");
  const setToken = (token) => localStorage.setItem("token", token);
  return {
    request,
    register,
    login,
    googleLogin,
    getCurrentUser,
    resendVerification,
    forgotPassword,
    resetPassword,
    logout,
    addIncome,
    syncOutbox,
    getIncomes,
    updateIncome,
    deleteIncome,
    addExpense,
    getExpenses,
    updateExpense,
    deleteExpense,
    addGoal,
    getGoals,
    addSavingToGoal,
    updateGoal,
    deleteGoal,
    getSummary,
    isAuthenticated,
    getToken,
    setToken,
  };
};

export default ApiService();

