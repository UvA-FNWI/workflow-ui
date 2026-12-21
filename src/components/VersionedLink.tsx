import {Link, type LinkProps} from "react-router";

import {useVersionedPath} from "~/hooks/useVersionedNavigate";

export function VersionedLink({to, ...props}: LinkProps) {
    const versionedPath = useVersionedPath();
    return <Link to={versionedPath(to)} {...props} />;
}
