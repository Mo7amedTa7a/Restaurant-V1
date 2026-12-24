import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { getErrorMessage } from "../../services/apiClient";

const TOKEN_KEY = "fomo_token";
const USER_KEY = "user";

const normalizeUser = (u) => {
  if (!u) return null;
  return {
    ...u,
    points: Number(u.points) || 0,
    address: u.address || "",
  };
};

const getInitialState = () => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (token && savedUser) {
      return {
        user: normalizeUser(JSON.parse(savedUser)),
        token,
        isLoggedIn: true,
        loading: false,
        error: null,
      };
    }
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  return {
    user: null,
    token: null,
    isLoggedIn: false,
    loading: false,
    error: null,
  };
};

export const registerUser = createAsyncThunk(
  "auth/register",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/auth/register", payload);
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "فشل إنشاء الحساب."));
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/auth/login", payload);
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "فشل تسجيل الدخول."));
    }
  },
);

export const fetchCurrentUser = createAsyncThunk(
  "auth/me",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/auth/me");
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  },
);

const AuthSlice = createSlice({
  name: "auth",
  initialState: getInitialState(),

  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isLoggedIn = false;
      state.error = null;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },

    setUserData: (state, action) => {
      if (!action.payload) return;
      const updated = normalizeUser(action.payload);
      state.user = updated;
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        const user = normalizeUser(action.payload.user);
        state.loading = false;
        state.user = user;
        state.token = action.payload.token;
        state.isLoggedIn = true;
        localStorage.setItem(TOKEN_KEY, action.payload.token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        const user = normalizeUser(action.payload.user);
        state.loading = false;
        state.user = user;
        state.token = action.payload.token;
        state.isLoggedIn = true;
        localStorage.setItem(TOKEN_KEY, action.payload.token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        const user = normalizeUser(action.payload.user);
        state.user = user;
        state.isLoggedIn = true;
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        if (!localStorage.getItem(TOKEN_KEY)) {
          state.user = null;
          state.token = null;
          state.isLoggedIn = false;
        }
      });
  },
});

export const { logout, setUserData } = AuthSlice.actions;

export default AuthSlice.reducer;
