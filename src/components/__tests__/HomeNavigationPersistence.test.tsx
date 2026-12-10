import {afterEach, beforeEach, expect, it, vi} from "vitest";

vi.mock("~/helpers/Environment", () => ({VITE_WEBAPI_URL: "http://api.test"}));

const user = {
    userName: "ada",
    displayName: "Ada Example",
    email: "ada@example.com",
    isSuperAdmin: false,
};

const defaults = {homePath: "/", coordinatorPath: "/", userName: ""};
const coordinatorPath = "/screens/project/overview";

async function loadApp() {
    // The slice reads sessionStorage when its module is loaded.
    vi.resetModules();
    const {store} = await import("~/store/store");
    const navigation = await import("~/store/homeNavigationSlice");
    const auth = await import("~/store/authSlice");
    return {store, navigation, auth};
}

beforeEach(() => {
    sessionStorage.clear();
});

afterEach(() => {
    sessionStorage.clear();
    vi.resetModules();
});

it("restores the home and coordinator paths after refresh", async () => {
    const app = await loadApp();
    app.store.dispatch(app.auth.setCurrentUser(user));
    app.store.dispatch(app.navigation.rememberHomePath(coordinatorPath));
    app.store.dispatch(app.navigation.rememberHomePath("/personal"));

    const saved = {
        homePath: "/personal",
        coordinatorPath,
        userName: user.userName,
    };
    expect(JSON.parse(sessionStorage.getItem("homeNavigation")!)).toEqual(saved);

    const refreshed = await loadApp();
    expect(refreshed.store.getState().homeNavigation).toEqual(saved);

    // Re-fetching the same user on refresh must not clear the saved paths.
    refreshed.store.dispatch(refreshed.auth.setCurrentUser(user));
    expect(refreshed.store.getState().homeNavigation).toEqual(saved);
});

it("clears saved paths when a different user signs in", async () => {
    const app = await loadApp();
    app.store.dispatch(app.auth.setCurrentUser(user));
    app.store.dispatch(app.navigation.rememberHomePath(coordinatorPath));

    const refreshed = await loadApp();
    refreshed.store.dispatch(refreshed.auth.setCurrentUser({...user, userName: "grace"}));

    const expected = {...defaults, userName: "grace"};
    expect(refreshed.store.getState().homeNavigation).toEqual(expected);
    expect(JSON.parse(sessionStorage.getItem("homeNavigation")!)).toEqual(expected);

    const nextRefresh = await loadApp();
    expect(nextRefresh.store.getState().homeNavigation).toEqual(expected);
});

it("persists a home-path reset across refreshes", async () => {
    const app = await loadApp();
    app.store.dispatch(app.auth.setCurrentUser(user));
    app.store.dispatch(app.navigation.rememberHomePath(coordinatorPath));
    app.store.dispatch(app.navigation.resetHomePath());

    const refreshed = await loadApp();
    expect(refreshed.store.getState().homeNavigation).toEqual({
        ...defaults,
        userName: user.userName,
    });
});

it("falls back to default paths when saved navigation is invalid", async () => {
    sessionStorage.setItem("homeNavigation", "{invalid json");

    const app = await loadApp();
    expect(app.store.getState().homeNavigation).toEqual(defaults);
});
