import type {LocalString} from "~/hooks/useTranslate";
import type {ApiErrorState} from "~/store/api/types/returnTypes.ts";

export type MessageVariant = "Success" | "Error" | "Info" | "Warning" | "Note";

export type Submission = {
    id: string;
    dateSubmitted?: string;
    permissions: RoleAction[];
    answers: Answer[];
    form: Form;
};

export type EffectResult = {
    redirectUrl?: string;
    showConfetti?: boolean;
    toast?: ToastEffect;
    error?: ApiErrorState;
};

export type ToastEffect = {
    type: MessageVariant;
    message: LocalString;
};

export type AnswerChange = {
    value: unknown;
    changedAt: string;
    changedBy?: string | null;
};

export type AnswerChangeGroup = {
    versionNumber: number;
    isInProgress: boolean;
    changes: AnswerChange[];
};

type QuestionMessages = {
    instanceId: string;
    questionName: string;
    canView: boolean;
    canAdd: boolean;
};

export type Answer = {
    id: string;
    questionName: string;
    value: unknown;
    isVisible: boolean;
    validationError?: LocalString;
    visibleChoices?: string[] | null;
    minDate?: string | null;
    maxDate?: string | null;
    files: StoredFile[];
    changes?: AnswerChangeGroup[] | null;
    messages?: QuestionMessages | null;
};

export type StoredFile = {
    id: string;
    name: string;
    accessToken: string;
    length: number;
};

export type Form = {
    name: string;
    title: LocalString;
    layout: FormLayout;
    pages: Page[];
    step?: string;
    confirmation?: FormConfirmation;
};

export type FormConfirmation = {
    title: LocalString;
    text: LocalString;
};

export type Page = {
    index: number;
    percentage?: number | null;
    name: string;
    title: LocalString;
    layout: PageLayout;
    elements: PageElement[];
    hasResults: boolean;
    isInCurrentForm: boolean;
    isActive: boolean;
};

export type QuestionBase = {
    name: string;
    text: LocalString;
    isRequired: boolean;
    isArray: boolean;
    hideInResults: boolean;
    description?: LocalString | null;
    shortText?: LocalString | null;
    linkedTo?: string | null;
    messages?: QuestionMessages | null;
};

export type WeightedQuestionBase = QuestionBase & {
    weight: number | null;
    percentage: number | null;
};

export type StringQuestion = QuestionBase & {
    type: "String";
    control?: StringControl | null;
    maxLength?: number | null;
    minLength?: number | null;
};

export type DateQuestion = QuestionBase & {
    type: "Date";
};

export type DateTimeQuestion = QuestionBase & {
    type: "DateTime";
};

export type IntQuestion = WeightedQuestionBase & {
    type: "Int";
};

export type DoubleQuestion = WeightedQuestionBase & {
    type: "Double";
};

export type CheckQuestion = QuestionBase & {
    type: "Check";
};

export type CurrencyQuestion = WeightedQuestionBase & {
    type: "Currency";
};

export type FileQuestion = QuestionBase & {
    type: "File";
    allowedFileTypes: string[];
    /** Maximum file size in bytes. */
    allowedFileSize: number;
};

export type UserQuestion = QuestionBase & {
    type: "User";
    allowsExternalUsers: boolean;
};

export type ChoiceQuestion = WeightedQuestionBase & {
    type: "Choice";
    choices: Choice[];
    control?: ChoiceControl | null;
    rubric?: RubricEntry[] | null;
    sorting?: Sorting | null;
};

export type ReferenceQuestion = QuestionBase & {
    type: "Reference";
    workflowDefinition?: string | null;
    control?: ChoiceControl | null;
};

export type ObjectQuestion = QuestionBase & {
    type: "Object";
    workflowDefinition?: string | null;
    control?: ObjectControl | null;
    subProperties?: Question[] | null;
};

export type WeightedQuestion = IntQuestion | DoubleQuestion | CurrencyQuestion | ChoiceQuestion;

export type Question =
    | StringQuestion
    | DateQuestion
    | DateTimeQuestion
    | IntQuestion
    | DoubleQuestion
    | CheckQuestion
    | CurrencyQuestion
    | FileQuestion
    | UserQuestion
    | ChoiceQuestion
    | ReferenceQuestion
    | ObjectQuestion;

export type PageElementKind = "Question" | "Text" | "Callout";

export type CollapsibleLabels = {expand: LocalString; collapse: LocalString};

export type PageElement = {
    kind: PageElementKind;
    question?: Question;
    callout?: Callout;
    text?: LocalString;
    collapsible?: CollapsibleLabels | null;
};

export type Callout = {
    variant: MessageVariant;
    title?: LocalString | null;
    text?: LocalString | null;
};

export type SortDirection = "Ascending" | "Descending";
export type ChoiceSortField = "Name" | "Text" | "Value" | "Description";

export type Sorting = {
    field: ChoiceSortField;
    direction: SortDirection;
};

export type RubricGrade = {
    name: string;
    text: LocalString;
};

export type RubricEntry = {
    name: string;
    description: LocalString;
    grades: RubricGrade[];
};

export type StringControl = "TextArea" | "Email" | "Phone";
export type ObjectControl = "InlineEditing" | "Modal";

export type Choice = {
    name: string;
    description?: LocalString;
    text: LocalString;
    value?: number;
};

export type PageLayout = "Normal" | "Condensed";
export type StepResultsType = "Normal" | "AssessmentPartOverview" | "AssessmentFinalOverview";
export type RoleAction =
    | "Preview"
    | "ViewAdminTools"
    | "View"
    | "Edit"
    | "Submit"
    | "Execute"
    | "CreateRelatedInstance"
    | "Undo"
    | "ViewCorrespondence"
    | "ViewHistory"
    | "AddMessages"
    | "ViewMessages";
export type DataType =
    | "File"
    | "Date"
    | "DateTime"
    | "User"
    | "Choice"
    | "Currency"
    | "Table"
    | "String"
    | "Double"
    | "Reference"
    | "Int"
    | "Check"
    | "Object";
export type ChoiceControl = "Dropdown" | "RadioList" | "Rubric" | "ComboBox";
export type FormLayout = "Normal" | "Compact" | "Modal";
