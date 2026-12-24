import {useState} from "react";

import {useParams} from "react-router";

import {
    Button,
    Card,
    Heading,
    Icon,
    Select,
    SelectItem,
    Separator,
    Skeleton,
    Text,
    useTabsWithLocalStorage,
} from "@uva-fnwi/datanose-ui";

import {FormPreviewButton} from "~/components/instance/FormPreviewButton";
import {getStepHierarchy} from "~/components/instance/resolveContentState";
import {VersionedLink} from "~/components/VersionedLink.tsx";
import {useJobTranslations} from "~/hooks/useJobTranslations";
import {useTranslate} from "~/hooks/useTranslate";
import {instancesEndpoints} from "~/store/api/instancesApi";
import {submissionsEndpoints} from "~/store/api/submissionsApi.ts";
import type {PreviewableForm} from "~/store/api/types/formPreviews";
import type {ActiveStep, Role, WorkflowStep} from "~/store/api/types/instances.ts";
import {clearRoleImpersonation, selectRoleImpersonationForInstance} from "~/store/authSlice";
import {useAppDispatch, useAppSelector} from "~/store/store";

export function AdminCard({
    workflowName,
    steps,
    canUseAdminTools,
    canImpersonate,
    previewableForms = [],
    previewLanguage,
}: {
    workflowName: string;
    steps: WorkflowStep[];
    canUseAdminTools: boolean;
    canImpersonate: boolean;
    previewableForms?: PreviewableForm[];
    previewLanguage?: string;
}) {
    const {id} = useParams<{id: string}>();
    const {t} = useTranslate("workflow");
    const {page} = useJobTranslations();
    return (
        <Card>
            <div className="flex flex-col gap-4">
                <Heading as="h3" size="sm">
                    {t("admin.title")}
                </Heading>
                {canUseAdminTools && id && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <VersionedLink className="block min-w-0" to={`/instance/${id}/admin`}>
                            <Button
                                intent="secondary"
                                size="medium"
                                width="full"
                                type="button"
                                leftIcon={<Icon name="visible-line" size="sm" color="current" />}
                            >
                                {t("admin_data.title")}
                            </Button>
                        </VersionedLink>
                        <VersionedLink className="block min-w-0" to={`/instance/${id}/jobs`}>
                            <Button
                                intent="secondary"
                                size="medium"
                                width="full"
                                type="button"
                                leftIcon={<Icon name="file-chart-line" size="sm" color="current" />}
                            >
                                {page.viewJobs}
                            </Button>
                        </VersionedLink>
                    </div>
                )}
                {id && (
                    <FormPreviewButton
                        instanceId={id}
                        forms={previewableForms}
                        language={previewLanguage}
                    />
                )}
                {canImpersonate && (
                    <ImpersonationControls workflowName={workflowName} steps={steps} />
                )}
            </div>
        </Card>
    );
}

function ImpersonationControls({
    workflowName,
    steps,
}: {
    workflowName: string;
    steps: WorkflowStep[];
}) {
    const {id} = useParams<{id: string}>();
    const {t, l} = useTranslate("workflow");
    const impersonate = useAppSelector((state) => selectRoleImpersonationForInstance(state, id));
    const {formId: openFormId, instanceId} = useAppSelector((state) => state.openForm);
    const dispatch = useAppDispatch();
    const [selectedRole, setSelectedRole] = useState<Role | null>(impersonate?.role ?? null);
    const {data: impersonationRoles, isLoading} = instancesEndpoints.getImpersonationRoles.useQuery(
        id ?? "",
        {
            skip: !id,
        },
    );

    const {data: activeSteps, isLoading: isLoadingActions} =
        instancesEndpoints.getImpersonationActions.useQuery(id ?? "", {skip: !id});

    const [impersonateRole, {isLoading: switchingRole}] =
        instancesEndpoints.impersonateRole.useMutation();
    const [generateDummyData] = submissionsEndpoints.generateDummySubmissionData.useMutation();

    const {activeIndex, onTabChange} = useTabsWithLocalStorage({
        tabs: ["step", "role"],
        storageKey: "workflow:admin:group-by",
    });
    const byStep = activeIndex === 0;
    const switchLabel = byStep ? t("admin.group_by_role") : t("admin.group_by_step");
    const {currentStep, groups} = groupActions(activeSteps ?? [], steps, l, byStep);

    if (isLoading || isLoadingActions) {
        return <Skeleton className="h-10 w-full" />;
    }

    function impersonationAction(roleName?: string) {
        if (
            !id ||
            !roleName ||
            switchingRole ||
            roleName === impersonate?.role.name ||
            !impersonationRoles?.some((role) => role.name === roleName)
        ) {
            return undefined;
        }

        return () => impersonateRole({instanceId: id, roleName});
    }

    const impersonateSelected = impersonationAction(selectedRole?.name);

    return (
        <div className="flex flex-col gap-4">
            <Heading as="h4" size="xs">
                {t("admin.impersonate_role_title")}
            </Heading>
            <Select
                placeholder={t("admin.impersonate_role_placeholder")}
                value={selectedRole?.name}
                onChange={(value) =>
                    setSelectedRole(impersonationRoles?.find((role) => role.name === value) ?? null)
                }
            >
                {impersonationRoles?.toSorted(apiLast).map((role) => (
                    <SelectItem key={role.name} title={l(role.title)}>
                        {l(role.title)}
                    </SelectItem>
                )) ?? []}
            </Select>
            <div className="flex w-full flex-row flex-wrap gap-2">
                <Button
                    onClick={impersonateSelected}
                    disabled={!impersonateSelected}
                    intent="primary"
                    leftIcon={<Icon name="user-line" size="sm" color="current" />}
                    className="min-w-24 flex-1"
                >
                    {t("admin.impersonate_role_button")}
                </Button>
                {impersonate !== null && (
                    <Button
                        intent="secondary"
                        variant="destructive"
                        onClick={() => {
                            dispatch(clearRoleImpersonation());
                            window.location.reload();
                        }}
                        leftIcon={<Icon name="cross-small-line" size="sm" color="current" />}
                        className="min-w-24 flex-1"
                    >
                        {t("admin.stop_impersonating_button")}
                    </Button>
                )}
            </div>
            {!!instanceId && !!openFormId && (
                <Button
                    intent="secondary"
                    variant="default"
                    onClick={() => generateDummyData({instanceId, submissionId: openFormId})}
                    leftIcon={<Icon name="sparkles-line" size="sm" color="current" />}
                >
                    {t("admin.fill_dummy_data_button")}
                </Button>
            )}
            <Separator />
            <div className="flex flex-col gap-3">
                <Heading as="h4" size="xs" className="wrap-anywhere">
                    {workflowName}
                </Heading>
                {currentStep ? (
                    <GroupName item={currentStep} isStep />
                ) : (
                    <Text size="sm" intent="secondary">
                        {t("admin.no_current_step")}
                    </Text>
                )}
                <div className="flex items-center justify-between gap-2">
                    <Heading as="h4" size="xs">
                        {t("admin.who_can_act_title")}
                    </Heading>
                    {groups.length > 0 && (
                        <Button
                            intent="ghost"
                            size="square"
                            width="none"
                            aria-label={switchLabel}
                            title={switchLabel}
                            onClick={() => onTabChange(byStep ? 1 : 0)}
                            className="size-7 shrink-0 rounded border-grey-400 dark:border-grey-600"
                        >
                            <Icon
                                name={byStep ? "bullet-list-line" : "user-line"}
                                size="sm"
                                color="current"
                                decorative
                            />
                        </Button>
                    )}
                </div>
                {groups.length === 0 ? (
                    <Text size="sm" intent="secondary">
                        {t("admin.no_actions")}
                    </Text>
                ) : (
                    <ul
                        role="list"
                        className="divide-y divide-grey-200 wrap-anywhere dark:divide-grey-700"
                    >
                        {groups.map(({heading, items}) => (
                            <li
                                key={heading.name}
                                className="py-2 first:pt-0 last:pb-0"
                                aria-current={heading.isCurrent ? "step" : undefined}
                            >
                                <GroupName
                                    item={heading}
                                    isStep={byStep}
                                    primary
                                    onImpersonate={
                                        byStep ? undefined : impersonationAction(heading.name)
                                    }
                                />
                                <ul role="list" className="mt-1.5 flex flex-col gap-2 pl-4">
                                    {items.map(({heading: item, actions}) => (
                                        <li
                                            key={item.name}
                                            aria-current={item.isCurrent ? "step" : undefined}
                                        >
                                            <GroupName
                                                item={item}
                                                isStep={!byStep}
                                                onImpersonate={
                                                    byStep
                                                        ? impersonationAction(item.name)
                                                        : undefined
                                                }
                                            />
                                            <ul role="list" className="pl-4">
                                                {actions.map(({label, hiddenTargets, source}) => (
                                                    <li
                                                        key={`${source.name}:${label}`}
                                                        className="flex items-start gap-2"
                                                    >
                                                        <svg
                                                            aria-hidden="true"
                                                            className="mt-1.25 size-2.5 shrink-0 text-grey-600 dark:text-grey-400"
                                                            viewBox="0 0 12 12"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.5"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        >
                                                            <path d="M1 1v7h10M8 5l3 3-3 3" />
                                                        </svg>
                                                        <Text
                                                            as="span"
                                                            size="sm"
                                                            intent="secondary"
                                                            title={[...hiddenTargets].join(", ")}
                                                        >
                                                            {label}
                                                            {actions.some(
                                                                (a) =>
                                                                    a.label === label &&
                                                                    a.source !== source,
                                                            ) &&
                                                                ` (${l(source.title) || source.name})`}
                                                        </Text>
                                                    </li>
                                                ))}
                                            </ul>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

function apiLast(a: Role, b: Role) {
    return Number(a.name === "Api") - Number(b.name === "Api");
}

type GroupHeading = Role & {isCurrent?: boolean};
type ActionGroup = {heading: GroupHeading; items: ActionItem[]};
type ActionItem = {
    heading: GroupHeading;
    actions: {label: string; hiddenTargets: Set<string>; source: ActiveStep}[];
};

function groupActions(
    steps: ActiveStep[],
    roots: WorkflowStep[],
    translate: ReturnType<typeof useTranslate>["l"],
    byStep: boolean,
) {
    const rootById = new Map<string, WorkflowStep>();
    for (const root of roots) {
        for (const step of getStepHierarchy(root)) rootById.set(step.id, root);
    }
    const resolved = steps.map((source) => {
        const root = rootById.get(source.name);
        return {
            source,
            name: root?.id ?? source.name,
            title: root?.title ?? source.title,
            isCurrent: source.isCurrent,
        };
    });
    const currentStep = resolved.find((step) => step.isCurrent);
    const groups = new Map<string, ActionGroup>();

    for (const {source, name, title} of resolved) {
        const step = {name, title, isCurrent: name === currentStep?.name};
        for (const role of source.roles) {
            if (role.name === "Api" || role.actions.length === 0) continue;

            const actions = new Map<string, Set<string>>();
            for (const {type, label, target} of role.actions) {
                const friendlyLabel = translate(label);
                const showTarget =
                    !friendlyLabel &&
                    target &&
                    role.actions.some((action) => action.type === type && action.target !== target);
                const actionName = friendlyLabel || (showTarget ? `${type} ${target}` : type);
                const hiddenTargets = actions.get(actionName) ?? new Set<string>();
                if (target && !showTarget && target !== actionName) {
                    hiddenTargets.add(target);
                }
                actions.set(actionName, hiddenTargets);
            }
            const [heading, item] = byStep ? [step, role] : [role, step];
            const group: ActionGroup = groups.get(heading.name) ?? {heading, items: []};
            let entry = group.items.find((entry) => entry.heading.name === item.name);
            if (!entry) {
                entry = {heading: item, actions: []};
                group.items.push(entry);
            }
            for (const [label, hiddenTargets] of actions) {
                entry.actions.push({label, hiddenTargets, source});
            }
            groups.set(heading.name, group);
        }
    }

    const currentFirst = (a: ActionGroup | ActionItem, b: ActionGroup | ActionItem) =>
        Number(!!b.heading.isCurrent) - Number(!!a.heading.isCurrent);
    const result = [...groups.values()];
    if (byStep) {
        result.sort(currentFirst);
    } else {
        for (const group of result) group.items.sort(currentFirst);
    }
    return {currentStep, groups: result};
}

function GroupName({
    item,
    isStep,
    primary,
    onImpersonate,
}: {
    item: GroupHeading;
    isStep: boolean;
    primary?: boolean;
    onImpersonate?: () => void;
}) {
    const {t, l} = useTranslate("workflow");
    const title = l(item.title);
    const shortcutLabel = t("admin.impersonate_as_role", {role: title || item.name});
    return (
        <div className="flex items-start gap-1.5">
            {isStep ? (
                <span
                    aria-hidden="true"
                    className="mx-0.5 size-2 shrink-0 self-center border border-black dark:border-white"
                />
            ) : (
                <Button
                    intent="ghost"
                    size="square"
                    width="none"
                    className="-mx-1.5 -my-0.5 size-6 shrink-0 self-center enabled:hover:text-navy-600 disabled:cursor-default dark:enabled:hover:text-navy-300"
                    title={shortcutLabel}
                    aria-label={shortcutLabel}
                    onClick={onImpersonate}
                    disabled={!onImpersonate}
                >
                    <Icon name="user-line" size="xs" color="current" decorative />
                </Button>
            )}
            <Text
                as="span"
                size={primary ? "md" : "sm"}
                fontWeight={primary || item.isCurrent ? "semibold" : "normal"}
                title={isStep && title && title !== item.name ? item.name : undefined}
            >
                {title || item.name}
            </Text>
        </div>
    );
}
