import type {RoleImpersonationResult} from "../api/types/instances";
import type {UserImpersonation} from "../api/types/users";
import {draftPreviewVersion} from "~/utils/draftPreview";

const ROLE_STORAGE_KEY = "workflow-impersonation-token";
const USER_STORAGE_KEY = "workflow-user-impersonation-token";

// A preview ID is unique and the role only needs to survive reloads of this tab.
function tokenStorage(key: string) {
    const preview = key === ROLE_STORAGE_KEY && draftPreviewVersion();
    return preview ? {storage: sessionStorage, key: preview} : {storage: localStorage, key};
}

// Loads a persisted token, dropping it once expired.
function loadExpiring<T extends {expiresAtUtc: string}>(tokenKey: string): T | null {
    try {
        const {storage, key} = tokenStorage(tokenKey);
        const stored = storage.getItem(key);
        if (!stored) return null;

        const parsed = JSON.parse(stored) as T;
        if (new Date(parsed.expiresAtUtc) <= new Date()) {
            storage.removeItem(key);
            return null;
        }

        return parsed;
    } catch {
        return null;
    }
}

function savePersisted<T>(tokenKey: string, value: T | null): void {
    try {
        const {storage, key} = tokenStorage(tokenKey);
        if (value === null) {
            storage.removeItem(key);
        } else {
            storage.setItem(key, JSON.stringify(value));
        }
    } catch (error) {
        console.error(`Error saving ${tokenKey}:`, error);
    }
}

export const loadPersistedRoleImpersonation = (): RoleImpersonationResult | null =>
    loadExpiring<RoleImpersonationResult>(ROLE_STORAGE_KEY);

export const saveRoleImpersonation = (token: RoleImpersonationResult | null): void =>
    savePersisted(ROLE_STORAGE_KEY, token);

export const loadPersistedUserImpersonation = (): UserImpersonation | null =>
    loadExpiring<UserImpersonation>(USER_STORAGE_KEY);

export const saveUserImpersonation = (value: UserImpersonation | null): void =>
    savePersisted(USER_STORAGE_KEY, value);
