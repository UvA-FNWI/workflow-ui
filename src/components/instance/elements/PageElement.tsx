import {CalloutElement} from "./CalloutElement";
import {QuestionElement, type QuestionElementProps} from "./QuestionElement";
import {TextElement} from "./TextElement";
import type {StepElement} from "~/store/api/types/instances";
import type {PageElement as PageElementType} from "~/store/api/types/submissions";

type PageElementProps =
    {element: StepElement} | ({element: PageElementType} & Omit<QuestionElementProps, "question">);

export const PageElement = (props: PageElementProps) => {
    switch (props.element.kind) {
        case "Text":
            return <TextElement text={props.element.text} />;
        case "Callout":
            return <CalloutElement callout={props.element.callout} />;
        case "Question": {
            if (!("instanceId" in props)) return null;
            const {element, ...questionProps} = props;
            return <QuestionElement question={element.question} {...questionProps} />;
        }
    }
};
