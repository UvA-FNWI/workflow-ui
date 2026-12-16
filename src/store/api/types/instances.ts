import type {IconType} from "@uva-fnwi/datanose-ui";

import type {LocalString} from "~/hooks/useTranslate";
import type {PreviewableForm} from "~/store/api/types/formPreviews";
import type {
    AnswerChangeGroup,
    FormLayout,
    Question,
    RoleAction,
    StepResultsType,
    Submission,
} from "~/store/api/types/submissions.ts";
import type {UserSearchResult} from "~/store/api/types/users.ts";
import type {WorkflowDefinition} from "~/store/api/types/workflowDefinitions.ts";

export type WorkflowInstanceField = {
    key: string | null;
    title: LocalString;
    value: string | string[] | LocalString | null;
    isHighlighted: boolean;
    order?: number;
};

export type DocumentVersionRelease = {
    majorVersion: number;
    versionLabel: string;
    releaseNote: string | null;
    releasedAt: string | null;
    releasedBy: string | null;
};

export type WorkflowInstance = {
    id: string;
    /** Rendered title, not a localized template. */
    title: string | null;
    workflowDefinition: WorkflowDefinition;
    currentStep: string | null;
    parentId: string | null;
    showParentInChrome: boolean;
    fields: WorkflowInstanceField[];
    steps: WorkflowStep[];
    submissions: Submission[];
    actions: Action[];
    pinnedActions: Action[];
    previewableForms?: PreviewableForm[];
    permissions: RoleAction[];
    canUseAdminTools: boolean;
    canImpersonate: boolean;
    viewerRoles: string[];
    infoCards: InfoCard[];
    stopMessage: LocalString | null;
    relatedScreens: RelatedScreen[];
    documentVersionReleases?: DocumentVersionRelease[] | null;
};

export type RelatedScreen = {
    workflowDefinition: string;
    screenName: string;
    title: LocalString;
    matchProperty?: string | null;
};

/**
 * A row from the instances-list endpoint. Keys are the requested property names (plus "id" and
 * "createdOn", which are always returned). The endpoint projects properties on demand, so the shape
 * beyond those is dynamic. "title" is only present when the request opts in with includeTitle.
 */
export type InstanceSummary = {
    id: string;
    createdOn: string;
    title?: string | null;
} & Record<string, unknown>;

/** Property definitions plus values keyed by dotted path. */
export type InstanceProperties = {
    properties: Question[];
    values: Record<string, unknown>;
    editablePaths: string[];
};

export type RecalculateCurrentStepsResult = {
    total: number;
    updated: number;
    unchanged: number;
};

export type StepHeaderStatus = {
    type: "Info" | "Attention" | "Success" | "Error";
    label: LocalString | null;
};

export type IconVariant = {
    type: string;
    color: string;
};

export type StepHierarchyMode = "Sequential" | "Parallel";
export type StepChildrenLayout = "Combined" | "CollapsibleRows";

export type UndoCandidate = {
    type: "FormSubmission" | "ExecuteAction";
    stepTitle: LocalString;
    sourceTitle: LocalString;
    occurredAt: string;
    operationId: string;
};

export type StepDeadline = {
    date: string | null;
    type: "Soft" | "Hard";
    isPassed: boolean;
    message: LocalString | null;
};

export type WorkflowStep = {
    id: string;
    isAvailable: boolean;
    isActive: boolean;
    title: LocalString;
    icon: IconVariant | null;
    event: string;
    dateCompleted: string | null;
    deadline: StepDeadline | null;
    children: WorkflowStep[] | null;
    versions: {current: WorkflowStepVersion | null; history: WorkflowStepVersion[]} | null;
    submissions: Submission[];
    headerStatus: StepHeaderStatus | null;
    resultsType: StepResultsType;
    expectsSubmission: boolean;
    hasSubmission: boolean;
    hierarchyMode: StepHierarchyMode;
    childrenLayout: StepChildrenLayout;
    /** Dossier section id from Step YAML (`group`); defaults to `general` when omitted. */
    group?: string;
    undoCandidate?: UndoCandidate | null;
    importStatus?: "Available" | "Unavailable" | "Restricted" | null;
    importedFrom?: {
        instanceId: string;
        stepId: string;
        participants: {displayName: string}[];
    } | null;
};

export type WorkflowStepVersion = {
    versionNumber: number;
    completionTimestamp: string | null;
    submissions: Submission[];
};

export type Action = {
    name: string;
    id: string;
    type: ActionType;
    form?: string;
    property?: string;
    title: LocalString;
    mail?: string;
    steps: string[];
    intent: ActionIntent;
    formLayout: FormLayout;
    autoOpenForm?: boolean;
};

export type ActionType = "SubmitForm" | "Execute" | "CreateInstance";
export type ActionIntent = "Primary" | "Secondary" | "Destructive";

export type Role = {
    name: string;
    title: LocalString;
};

export type AllowedAction = {
    type: RoleAction;
    label: LocalString | null;
    /** Action, form, or property identifier used when no label is configured. */
    target: string | null;
};

export type ActiveStepRole = Role & {
    actions: AllowedAction[];
};

export type ActiveStep = {
    name: string;
    title: LocalString;
    isCurrent: boolean;
    roles: ActiveStepRole[];
};

export type RoleImpersonationResult = {
    instanceId: string;
    role: Role;
    token: string;
    expiresAtUtc: string;
};

export type RelatedUserRoles = {
    role: string;
    title: LocalString;
    users: (UserSearchResult & {id: string})[];
    allowsExternalUsers: boolean;
    allowsAssignment: boolean;
    allowsMultipleUsers: boolean;
    canEdit: boolean;
};

export type RelatedUserGroup = {
    name: string;
    title: LocalString;
    userRoles: RelatedUserRoles[];
};

type InfoCardBase = {
    name: string;
    title: LocalString;
};

export type InfoCardField = {
    title: LocalString;
    value: unknown;
    href: string | null;
    icon: IconType | null;
};

export type InfoCardItem = {
    name: string;
    text: LocalString;
    type: "Link" | "Download";
    url: LocalString;
};

export type MessagesInfoCard = {
    name: string;
    type: "Messages";
    title: LocalString | null;
};

export type InfoCard =
    | (InfoCardBase & {
          type: "User";
          user: {displayName: string; picture: string | null} | null;
          fields?: InfoCardField[] | null;
          emptyText: LocalString | null;
      })
    | (InfoCardBase & {
          type: "RelatedUsers";
          groups?: RelatedUserGroup[] | null;
          items?: InfoCardItem[] | null;
      })
    | (InfoCardBase & {type: "Links"; items?: InfoCardItem[] | null})
    | (InfoCardBase & {type: "Text"; content?: LocalString | null})
    | (InfoCardBase & {type: "Progress"})
    | MessagesInfoCard;

export type InstanceHistoryType = "Event" | "Property" | "Undo";

export type InstanceHistoryItem = {
    id: string;
    type: InstanceHistoryType;
    title: LocalString;
    timestamp: string;
    user: UserSearchResult;
    propertyHistory?: PropertyHistory;
    undoHistory?: UndoHistory;
    /** Form name when this row is a form submission event. */
    sourceForm?: string | null;
};

export type PropertyHistory = {
    question: Question;
    answerChangeGroup: AnswerChangeGroup;
};

export type UndoHistory = {
    reason?: string;
};
