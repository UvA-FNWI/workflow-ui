import type {LocalString} from "~/hooks/useTranslate";
import type {IconVariant} from "~/store/api/types/instances";
import type {Callout} from "~/store/api/types/submissions";

export type WorkflowScreen = {
    name: string;
    title: LocalString | null;
    description: LocalString | null;
    index: number | null;
    group?: string;
};

export type DocumentVersionsSettings = {
    enabled: boolean;
    releaseStep: string;
    releaseForm: string;
    releaseReasonQuestion: string;
    releaseLogProperty: string;
    releaseRegisterProperty?: string;
    versionLabelProperty: string;
    releasedMajorProperty: string;
    workingMinorProperty: string;
    statusBadgeProperty: string;
    approvedStatusValue: string;
    releasedEvent: string;
    historyHiddenProperties: string[];
    historyHideBareEvents: string[];
    historyHideFormSubmissions: string[];
    pdfApprovalEvents?: string[];
};

export type WorkflowDefinition = {
    name: string;
    title: LocalString | null;
    titlePlural: LocalString;
    description: LocalString | null;
    index: number | null;
    icon: IconVariant | null;
    isAlwaysVisible: boolean;
    inheritsFrom: string | null;
    isEmbedded: boolean;
    screens: WorkflowScreen[];
    canCreateInstance: boolean;
    /** Whether the definition has no steps. */
    isPropertyOnly: boolean;
    properties: string[];
    messagesEnabled?: boolean;
    messages?: {
        term?: LocalString | null;
        termPlural?: LocalString | null;
        fieldsAllowAll?: boolean;
        layout?: "threaded" | "flat";
        allowClose?: boolean;
        maxReplyDepth?: number | null;
        callout?: Callout | null;
    };
    documentVersions?: DocumentVersionsSettings | null;
    pdfExportEnabled?: boolean;
};
