import type {LocalString} from "~/hooks/useTranslate";
import type {WorkflowInstanceField} from "~/store/api/types/instances";

function findFieldValue(fields: WorkflowInstanceField[] | undefined, key: string) {
    return fields?.find((f) => f.key === key)?.value;
}

export function getFieldValue(fields: WorkflowInstanceField[] | undefined, key: string) {
    return findFieldValue(fields, key);
}

export function getNumericField(
    fields: WorkflowInstanceField[] | undefined,
    key: string,
): number | undefined {
    const value = findFieldValue(fields, key);
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value);
    return undefined;
}

export function getStringField(
    fields: WorkflowInstanceField[] | undefined,
    key: string,
): string | undefined {
    const value = findFieldValue(fields, key);
    if (typeof value === "string") {
        return value;
    }
    if (typeof value === "number" || typeof value === "boolean") {
        return String(value);
    }
    if (value !== undefined && value !== null) {
        console.warn(`Expected string for field "${key}", got ${typeof value}`);
    }
    return undefined;
}

export function getLocalStringField(
    fields: WorkflowInstanceField[] | undefined,
    key: string,
): string | LocalString | undefined {
    const value = findFieldValue(fields, key);
    if (typeof value === "string") {
        return value;
    }
    if (value !== null && typeof value === "object" && ("en" in value || "nl" in value)) {
        return value as LocalString;
    }
    if (value !== undefined && value !== null) {
        console.warn(`Expected string or LocalString for field "${key}", got ${typeof value}`);
    }
    return undefined;
}
