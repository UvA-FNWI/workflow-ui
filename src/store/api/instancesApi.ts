import {setRoleImpersonation} from "../authSlice";
import {baseApi} from "./baseApi";
import type {
    ActiveStep,
    InstanceHistoryItem,
    InstanceProperties,
    InstanceSummary,
    RecalculateCurrentStepsResult,
    Role,
    RoleImpersonationResult,
    WorkflowInstance,
} from "./types/instances";
import type {Correspondence} from "~/store/api/types/correspondence.ts";
import type {AssignRelatedUserParams, RemoveRelatedUserParams} from "~/store/api/types/params.ts";
import type {Choice} from "~/store/api/types/submissions.ts";

export const instancesApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getInstance: builder.query<WorkflowInstance, string>({
            query: (id: string) => `/WorkflowInstances/${id}`,
            providesTags: (_result, _error, id: string) => [{type: "Instance", id}],
        }),
        getInstances: builder.query<InstanceSummary[], string>({
            query: (workflowDefinition: string) => ({
                url: `/WorkflowInstances/Instances/${workflowDefinition}`,
                params: {includeTitle: true},
            }),
            providesTags: ["Instance"],
        }),
        getInstanceProperties: builder.query<InstanceProperties, string>({
            query: (id: string) => `/WorkflowInstances/${id}/Properties`,
            providesTags: (_result, _error, id: string) => [
                {type: "Instance", id},
                {type: "InstanceActions", id},
            ],
        }),
        getPropertyChoices: builder.query<Choice[], {instanceId: string; path: string}>({
            query: ({instanceId, path}) =>
                `/WorkflowInstances/${instanceId}/Properties/${path}/Choices`,
            providesTags: (_result, _error, {instanceId}) => [{type: "Choices", id: instanceId}],
        }),
        saveInstanceProperty: builder.mutation<
            void,
            {instanceId: string; path: string; value: unknown}
        >({
            query: ({instanceId, path, value}) => ({
                url: `/WorkflowInstances/${instanceId}/Properties/${path}`,
                method: "POST",
                body: {value},
            }),
            // Property changes can affect steps and the title.
            invalidatesTags: (_result, _error, {instanceId}) => [
                "Instance",
                {type: "Choices", id: instanceId},
                "Screen",
            ],
        }),
        createInstance: builder.mutation<
            WorkflowInstance,
            {
                workflowDefinition: string;
                parentId?: string;
                initialProperties?: Record<string, unknown>;
            }
        >({
            query: (body) => ({
                url: "/WorkflowInstances",
                method: "POST",
                body,
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Instance",
                "Screen",
                ...(arg.parentId
                    ? [
                          {type: "Instance" as const, id: arg.parentId},
                          {type: "InstanceActions" as const, id: arg.parentId},
                      ]
                    : []),
            ],
        }),
        recalculateCurrentSteps: builder.mutation<RecalculateCurrentStepsResult, string>({
            query: (workflowDefinition) => ({
                url: `/WorkflowInstances/Instances/${workflowDefinition}/RecalculateCurrentStep`,
                method: "POST",
            }),
            invalidatesTags: ["Instance", "Screen"],
        }),
        undo: builder.mutation<
            WorkflowInstance,
            {instanceId: string; operationId: string; reason: string}
        >({
            query: ({instanceId, operationId, reason}) => ({
                url: `/WorkflowInstances/${instanceId}/Undo`,
                method: "POST",
                body: {operationId, reason},
            }),
            invalidatesTags: (_result, error, {instanceId}) =>
                error
                    ? []
                    : [
                          "Instance",
                          "Screen",
                          {type: "Assessments", instanceId},
                          {type: "Choices", id: instanceId},
                          {type: "Submission", instanceId},
                      ],
            async onQueryStarted({instanceId}, {dispatch, queryFulfilled}) {
                const result = await queryFulfilled.catch(() => undefined);
                if (!result) return;
                const {data} = result;
                dispatch(instancesApi.util.updateQueryData("getInstance", instanceId, () => data));
            },
        }),
        getImpersonationRoles: builder.query<Role[], string>({
            query: (instanceId: string) => `/WorkflowInstances/${instanceId}/Impersonation/Roles`,
            providesTags: (_result, _error, instanceId) => [
                {type: "Instance", id: instanceId},
                {type: "InstanceActions", id: instanceId},
            ],
        }),
        getImpersonationActions: builder.query<ActiveStep[], string>({
            query: (instanceId: string) => `/WorkflowInstances/${instanceId}/impersonation/actions`,
            // Mutations that patch the Instance cache directly invalidate InstanceActions instead.
            providesTags: (_result, _error, instanceId: string) => [
                {type: "Instance", id: instanceId},
                {type: "InstanceActions", id: instanceId},
            ],
        }),
        impersonateRole: builder.mutation<
            RoleImpersonationResult,
            {instanceId: string; roleName: string}
        >({
            query: ({instanceId, roleName}) => ({
                url: `/WorkflowInstances/${instanceId}/Impersonation`,
                method: "POST",
                body: {role: roleName},
            }),
            async onQueryStarted(_arg, {dispatch, queryFulfilled}) {
                try {
                    const {data} = await queryFulfilled;
                    dispatch(setRoleImpersonation(data));
                    window.location.reload();
                } catch {
                    return;
                }
            },
        }),
        assignRelatedUser: builder.mutation<void, AssignRelatedUserParams>({
            query: ({instanceId, property, user, externalUser}: AssignRelatedUserParams) => ({
                url: `/WorkflowInstances/${instanceId}/RelatedUsers/${property}`,
                method: "POST",
                body: {user, externalUser},
            }),
            invalidatesTags: ["Instance", "Screen"],
        }),
        removeRelatedUser: builder.mutation<void, RemoveRelatedUserParams>({
            query: ({instanceId, property, userId}: RemoveRelatedUserParams) => ({
                url: `/WorkflowInstances/${instanceId}/RelatedUsers/${property}/${userId}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Instance", "Screen"],
        }),
        getCorrespondence: builder.query<Correspondence[], string>({
            query: (instanceId: string) => `/WorkflowInstances/${instanceId}/Correspondence`,
            providesTags: (_result, _error, instanceId: string) => [
                {type: "Instance", id: instanceId},
                {type: "InstanceActions", id: instanceId},
            ],
        }),
        getHistory: builder.query<InstanceHistoryItem[], string>({
            query: (instanceId: string) => `/WorkflowInstances/${instanceId}/History`,
            providesTags: (_result, _error, instanceId: string) => [
                {type: "Instance", id: instanceId},
                {type: "InstanceActions", id: instanceId},
            ],
        }),
    }),
});

export const {endpoints: instancesEndpoints, useCreateInstanceMutation} = instancesApi;
