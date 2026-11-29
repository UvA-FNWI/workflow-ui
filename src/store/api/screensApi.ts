import {baseApi} from "./baseApi";
import type {BulkActionParams, BulkActionResult, ScreenData} from "./types/screens";

function bulkActionRequest({
    workflowDefinition,
    screenName,
    actionName,
    instanceIds,
}: BulkActionParams) {
    return {
        url: `/Screens/${encodeURIComponent(workflowDefinition)}/${encodeURIComponent(screenName)}/BulkActions/${encodeURIComponent(actionName)}`,
        method: "POST",
        body: {instanceIds},
    };
}

export const screensApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getScreen: builder.query<
            ScreenData,
            {workflowDefinition: string; screenName: string; parentId?: string}
        >({
            query: ({workflowDefinition, screenName, parentId}) => ({
                url: `/Screens/${workflowDefinition}/${screenName}`,
                params: parentId ? {parentId} : undefined,
            }),
            keepUnusedDataFor: 0,
            providesTags: (_result, _error, {workflowDefinition, screenName, parentId}) => [
                {type: "Screen", id: `${workflowDefinition}-${screenName}-${parentId ?? "all"}`},
            ],
        }),
        previewBulkAction: builder.query<BulkActionResult, BulkActionParams>({
            query: (params) => {
                const request = bulkActionRequest(params);
                return {...request, url: `${request.url}/Preview`};
            },
            keepUnusedDataFor: 0,
        }),
        executeBulkAction: builder.mutation<BulkActionResult, BulkActionParams>({
            query: bulkActionRequest,
            invalidatesTags: (_result, _error, {workflowDefinition, screenName, instanceIds}) => [
                {type: "Screen", id: `${workflowDefinition}-${screenName}-all`},
                "Instance",
                ...instanceIds.map((id) => ({type: "InstanceActions" as const, id})),
                "Submission",
                "Assessments",
            ],
        }),
    }),
});

export const {useGetScreenQuery, usePreviewBulkActionQuery, useExecuteBulkActionMutation} =
    screensApi;
