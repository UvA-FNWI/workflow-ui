import type {Store} from "@reduxjs/toolkit";

import {HOME_NAVIGATION_KEY} from "./homeNavigationSlice";

export function persistHomeNavigation(store: Store) {
    let lastSaved = store.getState().homeNavigation;

    store.subscribe(() => {
        const current = store.getState().homeNavigation;
        if (current === lastSaved) return;
        lastSaved = current;
        sessionStorage.setItem(HOME_NAVIGATION_KEY, JSON.stringify(current));
    });
}
