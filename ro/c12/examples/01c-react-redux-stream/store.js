// Păstrează valorile după ID. O modificare înlocuiește o valoare, iar un instantaneu reface întregul panou.
import { configureStore, createSlice } from "@reduxjs/toolkit";

const widgets = createSlice({
  name: "widgets",
  initialState: { byId: {} },
  reducers: {
    snapshot(state, { payload }) {
      state.byId = Object.fromEntries(
        payload.map((value, index) => [index + 1, value]),
      );
    },
    changed(state, { payload }) {
      state.byId[payload.id] = payload.value;
    },
  },
});

export const { snapshot, changed } = widgets.actions;
export const store = configureStore({ reducer: { widgets: widgets.reducer } });
