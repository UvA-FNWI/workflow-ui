export function draftPreviewVersion(params = new URLSearchParams(window.location.search)) {
    const version = params.get("version");
    return version?.startsWith("draft-preview-") ? version : null;
}
