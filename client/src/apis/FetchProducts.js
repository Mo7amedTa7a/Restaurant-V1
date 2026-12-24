import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import apiClient, { getErrorMessage } from "../services/apiClient";

export const fetchProducts = createAsyncThunk(
  "products/getProducts",
  async (_, { signal, rejectWithValue }) => {
    try {
      const { data } = await apiClient.get("/menu", { signal });
      return data;
    } catch (err) {
      if (axios.isCancel(err) || err?.name === "CanceledError") {
        throw err;
      }
      return rejectWithValue(
        getErrorMessage(
          err,
          "تعذّر تحميل المنيو من قاعدة البيانات، تأكد من تشغيل سيرفر الباك إند.",
        ),
      );
    }
  },
);
