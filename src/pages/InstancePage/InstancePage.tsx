import {useParams} from "react-router";

import {Button, cn} from "@uva-fnwi/datanose-ui";
import {cva} from "class-variance-authority";

import {PageAnimations} from "./PageAnimations";
import animationStyles from "./PageAnimations.module.css";
import App from "~/App";
import {VersionedLink} from "~/components/VersionedLink";
import {useDocumentTitle} from "~/hooks/useDocumentTitle";
import {useTranslate} from "~/hooks/useTranslate";
import {instancesEndpoints} from "~/store/api/instancesApi";
import type {InstancePageButton} from "~/store/api/types/instances";

const pageButtonClasses = cva(
    [
        "inline-flex min-h-11 max-w-full items-center justify-center rounded-xs px-4 py-2",
        "font-sans text-base font-semibold no-underline",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
    ],
    {
        variants: {
            intent: {
                Primary: "bg-red-600 text-white hover:bg-red-800",
                Secondary:
                    "border border-black bg-white text-black hover:bg-black hover:text-white",
            },
        },
    },
);

function PageButton({label, url, intent}: InstancePageButton) {
    const {l} = useTranslate();
    const target = new URL(url, window.location.origin);
    const className = pageButtonClasses({intent});

    if (target.origin === window.location.origin) {
        return (
            <VersionedLink className={className} to={target}>
                {l(label)}
            </VersionedLink>
        );
    }

    if (target.protocol !== "https:") return null;
    return (
        <a className={className} href={target.href} rel="noreferrer">
            {l(label)}
        </a>
    );
}

function PageError({error, retry}: {error: unknown; retry: () => void}) {
    const {t} = useTranslate("common");
    const unavailable =
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        (error.status === 403 || error.status === 404);

    return (
        <>
            <h1 className="text-xl">
                {unavailable ? t("instance_page.unavailable") : t("instance_page.error")}
            </h1>
            {!unavailable && (
                <Button intent="primary" onClick={retry}>
                    {t("instance_page.retry")}
                </Button>
            )}
            <VersionedLink className="underline" to="/">
                {t("instance_page.home")}
            </VersionedLink>
        </>
    );
}

export default function InstancePage() {
    const {id = "", pageName = ""} = useParams();
    const {l, t, language} = useTranslate("common");
    const {
        currentData: page,
        error,
        isFetching,
        refetch,
    } = instancesEndpoints.getInstancePage.useQuery(
        {id, pageName},
        {refetchOnMountOrArgChange: true},
    );
    useDocumentTitle(error ? null : l(page?.title));

    if (error || !page) {
        return (
            <App fullScreen>
                <div
                    className="flex min-h-full flex-col items-center justify-center gap-5 p-6 text-center"
                    lang={language}
                >
                    {isFetching ? (
                        <p role="status">{t("instance_page.loading")}</p>
                    ) : (
                        <PageError error={error} retry={refetch} />
                    )}
                </div>
            </App>
        );
    }

    const fullScreen = page.layout === "FullScreen";
    return (
        <App fullScreen={fullScreen}>
            <section
                className={cn(
                    animationStyles.stage,
                    "relative isolate grid min-h-full place-items-center overflow-hidden bg-grey-300 px-4 py-8 text-black",
                    fullScreen && "border-l-[min(6vw,6rem)] border-red-brand",
                )}
                lang={language}
                aria-labelledby="instance-page-title"
            >
                <PageAnimations key={`${id}/${pageName}`} animations={page.animations} />
                <div
                    className={cn(
                        "z-1 w-full min-w-0 rounded-xs bg-white text-center text-balance wrap-anywhere whitespace-pre-line",
                        fullScreen
                            ? "max-w-xs px-5 py-7 font-serif text-xl/tight xl:max-w-sm xl:px-6 xl:py-8 xl:text-2xl/tight"
                            : "max-w-lg p-5 sm:p-8",
                    )}
                >
                    <h1
                        id="instance-page-title"
                        className={cn(!fullScreen && "mb-3 font-sans text-2xl/tight font-semibold")}
                    >
                        {l(page.title)}
                        {page.highlight && (
                            <strong
                                className={cn(
                                    "my-1 block text-8xl",
                                    fullScreen && "max-xl:my-1.5 max-xl:text-7xl",
                                )}
                            >
                                {l(page.highlight)}
                            </strong>
                        )}
                    </h1>
                    <p>{l(page.message)}</p>
                    {page.buttons.length > 0 && (
                        <div className="mx-auto mt-8 grid w-fit max-w-full grid-cols-1 gap-3">
                            {page.buttons.map((button) => (
                                <PageButton key={`${button.url}:${button.label.en}`} {...button} />
                            ))}
                        </div>
                    )}
                    {page.footer && (
                        <p className={fullScreen ? "mt-6" : "mt-5"}>{l(page.footer)}</p>
                    )}
                </div>
            </section>
        </App>
    );
}
