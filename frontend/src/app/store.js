import {
  configureStore,
  createSlice,
} from "@reduxjs/toolkit";

const appSlice = createSlice({
  name: "app",

  initialState: {
    applicationName: "Maithili",
    language: "en",
  },

  reducers: {
    setLanguage: (state, action) => {
      state.language = action.payload;
    },
  },
});

export const {
  setLanguage,
} = appSlice.actions;

export const store = configureStore({
  reducer: {
    app: appSlice.reducer,
  },
});

export default store;