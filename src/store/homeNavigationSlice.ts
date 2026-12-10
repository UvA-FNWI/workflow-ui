import {createSlice, type PayloadAction} from "@reduxjs/toolkit";

import {clearCurrentUser, setCurrentUser} from "./authSlice";

export const HOME_NAVIGATION_KEY = "homeNavigation";

const defaultState = {
    homePath: "/",
    coordinatorPath: "/",
    userName: "",
};

function loadState() {
    try {
        const saved = sessionStorage.getItem(HOME_NAVIGATION_KEY);
        return saved ? {...defaultState, ...JSON.parse(saved)} : defaultState;
    } catch {
        return defaultState;
    }
}

const initialState = loadState();

const homeNavigationSlice = createSlice({
    name: "homeNavigation",
    initialState,
    reducers: {
        rememberHomePath(state, {payload}: PayloadAction<string>) {
            state.homePath = payload;
            if (payload !== "/personal") state.coordinatorPath = payload;
        },
        resetHomePath(state) {
            state.homePath = "/";
            state.coordinatorPath = "/";
        },
    },
    extraReducers: (builder) => {
        builder.addCase(clearCurrentUser, () => defaultState);
        builder.addCase(setCurrentUser, (state, {payload}) => {
            const userName = payload?.userName ?? "";
            if (userName !== state.userName) return {...defaultState, userName};
        });
    },
});

export const {rememberHomePath, resetHomePath} = homeNavigationSlice.actions;
export default homeNavigationSlice.reducer;
