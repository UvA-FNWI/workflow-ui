import {type ReactElement, type ReactNode} from "react";

import {type To, useOutletContext} from "react-router";

import {Container, Tab, TabList, TabPanel, TabPanels, Tabs} from "@uva-fnwi/datanose-ui";

import type {HomeLayoutContext} from "~/components/HomeLayout";
import {PageHeader} from "~/components/PageHeader";
import {useTranslate} from "~/hooks/useTranslate";

type HomePageProps = {
    title: ReactNode;
    description?: ReactNode;
    coordinatorTabLabel?: ReactNode;
    personalTabLabel?: ReactNode;
    personalContent?: ReactNode;
    isLoading?: boolean;
    toolbar?: ReactNode;
    alternateContent?: ReactElement;
    children: ReactNode;
    /** Hub-only back link (e.g. search results → register overview). */
    backLabel?: ReactNode;
    backTo?: To;
};

export function HomePage({
    title,
    description,
    coordinatorTabLabel,
    personalTabLabel,
    personalContent,
    isLoading = false,
    toolbar,
    alternateContent,
    children,
    backLabel: backLabelProp,
    backTo: backToProp,
}: HomePageProps) {
    const navigation = useOutletContext<HomeLayoutContext | undefined>();
    const {t} = useTranslate("workflow");
    const showRoleTabs = navigation?.showRoleTabs;
    const backLabel = backLabelProp ?? (navigation?.showBackToChoices ? t("home") : undefined);
    const backTo = backToProp ?? "/";
    const body = showRoleTabs ? (
        <Tabs activeIndex={navigation.activeTab} onTabChange={navigation.onTabChange}>
            <TabList className="mb-6">
                <Tab>{coordinatorTabLabel ?? t("overview.coordinator_view")}</Tab>
                <Tab>{personalTabLabel ?? t("overview.personal_view")}</Tab>
            </TabList>
            <TabPanels>
                <TabPanel>{children}</TabPanel>
                <TabPanel>{personalContent ?? children}</TabPanel>
            </TabPanels>
        </Tabs>
    ) : (
        children
    );

    return (
        <Container maxWidth={1280}>
            <PageHeader
                title={title}
                description={description}
                backLabel={backLabel}
                backTo={backTo}
                className={showRoleTabs ? "mb-2" : undefined}
                isLoading={isLoading}
            />
            {!isLoading && (
                <>
                    {toolbar}
                    <div hidden={alternateContent !== undefined}>{body}</div>
                    {alternateContent}
                </>
            )}
        </Container>
    );
}
