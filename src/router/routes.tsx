import {createBrowserRouter, type RouteObject} from "react-router";

import App from "../App";
import AuthGuard from "../components/AuthGuard";
import {HomeLayout} from "../components/HomeLayout";
import AuthCallback from "../pages/AuthCallback";
import CanvasCallback from "../pages/CanvasCallback";
import InstancePage from "../pages/InstancePage/InstancePage";
import Overview from "../pages/Overview";
import Personal from "../pages/Personal";
import PersonOverview from "../pages/PersonOverview";
import VersionNotFound from "../pages/VersionNotFound";
import {developRoutes} from "./developRoutes";
import {instanceRoutes} from "./instanceRoutes";
import screenRoutes from "./screenRoutes";

const routes: RouteObject[] = [
    {
        path: "/callback",
        element: <AuthCallback />,
    },
    {
        path: "/canvas",
        element: <CanvasCallback />,
    },
    {
        path: "/version-not-found",
        element: <VersionNotFound />,
    },
    {
        element: <AuthGuard />,
        children: [
            {path: "/instance/:id/pages/:pageName", element: <InstancePage />},
            {
                path: "/",
                element: <App />,
                children: [
                    {
                        element: <HomeLayout />,
                        children: [
                            {index: true, element: <Overview />},
                            {path: "/personal", element: <Personal />},
                            ...screenRoutes,
                        ],
                    },
                    {path: "/personal/:personId", element: <PersonOverview />},
                    ...instanceRoutes,
                    ...developRoutes,
                ],
            },
        ],
    },
];

export const router = createBrowserRouter(routes);

export default router;
