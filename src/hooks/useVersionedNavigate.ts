import {useCallback} from "react";

import {type NavigateOptions, parsePath, type To, useNavigate, useSearchParams} from "react-router";

/** Reload the app when switching workflow versions so cached data is cleared. */
export function setWorkflowVersion(version: string | null) {
    const params = new URLSearchParams(window.location.search);
    if (version) params.set("version", version);
    else params.delete("version");
    window.location.search = params.toString();
}

/** Carry the current version across app links and redirects unless the target specifies one. */
export function useVersionedPath() {
    const [params] = useSearchParams();
    const version = params.get("version");

    return useCallback(
        (to: To): To => {
            if (typeof to === "string") {
                if (
                    version === null ||
                    new URL(to, window.location.href).origin !== window.location.origin
                )
                    return to;
                to = parsePath(to);
            } else if (!(to instanceof URL)) {
                return to;
            }

            const {pathname, search, hash} = to;
            if (version === null || new URLSearchParams(search).has("version"))
                return {pathname, search, hash};

            const query = new URLSearchParams({version});
            return {pathname, search: search ? `${search}&${query}` : `?${query}`, hash};
        },
        [version],
    );
}

export function useVersionedNavigate() {
    const navigate = useNavigate();
    const versionedPath = useVersionedPath();
    return useCallback(
        (to: To, options?: NavigateOptions) => navigate(versionedPath(to), options),
        [navigate, versionedPath],
    );
}
