import {afterEach, expect, it} from "vitest";

import type {RoleImpersonationResult} from "../api/types/instances";
import {loadPersistedRoleImpersonation, saveRoleImpersonation} from "./storage";

const role = (token: string): RoleImpersonationResult => ({
    instanceId: "example",
    role: {name: "Student", title: {en: "Student", nl: "Student"}},
    token,
    expiresAtUtc: new Date(Date.now() + 60_000).toISOString(),
});

afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, "", "/");
});

it("keeps a preview role in this tab without replacing the regular role", () => {
    saveRoleImpersonation(role("regular"));
    window.history.replaceState({}, "", "?version=draft-preview-one");
    expect(loadPersistedRoleImpersonation()).toBeNull();
    saveRoleImpersonation(role("preview"));
    expect(loadPersistedRoleImpersonation()?.token).toBe("preview");

    window.history.replaceState({}, "", "?version=draft-preview-two");
    expect(loadPersistedRoleImpersonation()).toBeNull();
    window.history.replaceState({}, "", "?version=draft-preview-one");
    sessionStorage.clear();
    expect(loadPersistedRoleImpersonation()).toBeNull();

    window.history.replaceState({}, "", "/");
    expect(loadPersistedRoleImpersonation()?.token).toBe("regular");
});
