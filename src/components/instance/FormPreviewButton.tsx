import {useState} from "react";

import {Button, Icon} from "@uva-fnwi/datanose-ui";

import {FormPreviewModal} from "./FormPreviewModal";
import {TranslationLanguageContext} from "~/hooks/translationLanguage";
import {useTranslate} from "~/hooks/useTranslate";
import type {PreviewableForm} from "~/store/api/types/formPreviews";

export function FormPreviewButton({
    instanceId,
    forms,
    language,
}: {
    instanceId: string;
    forms: PreviewableForm[];
    language?: string;
}) {
    const {t, l} = useTranslate("workflow", {lng: language});
    const [open, setOpen] = useState(false);

    if (forms.length === 0) return null;

    const label = l(forms[0].label);
    const sharedLabel = label && forms.every((form) => l(form.label) === label) ? label : null;

    return (
        <>
            <Button
                intent="secondary"
                lang={language}
                aria-haspopup="dialog"
                leftIcon={<Icon name="visible-line" size="sm" color="current" decorative />}
                onClick={() => setOpen(true)}
            >
                {sharedLabel ?? t("form_preview.entry_point", {count: forms.length})}
            </Button>
            {open && (
                <TranslationLanguageContext value={language}>
                    <FormPreviewModal
                        instanceId={instanceId}
                        forms={forms}
                        onClose={() => setOpen(false)}
                    />
                </TranslationLanguageContext>
            )}
        </>
    );
}
