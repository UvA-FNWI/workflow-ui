import {Provider} from "react-redux";

import {configureStore, type Middleware} from "@reduxjs/toolkit";
import {cleanup, fireEvent, render, screen} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {UserPickerInput} from "../UserPickerInput";
import {baseApi} from "~/store/api/baseApi";
import "~/store/api/usersApi";

const request = vi.hoisted(() => vi.fn());

vi.mock("~/store/api/baseApi", async () => {
    const {createApi} = await import("@reduxjs/toolkit/query/react");
    return {
        baseApi: createApi({baseQuery: request, endpoints: () => ({})}),
    };
});

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({t: (key: string) => key}),
}));

afterEach(() => {
    cleanup();
    request.mockReset();
});

it("shows directory unavailable when global Find returns 503", async () => {
    const store = configureStore({
        reducer: {[baseApi.reducerPath]: baseApi.reducer},
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware().concat(baseApi.middleware as Middleware),
    });
    request.mockResolvedValueOnce({error: {status: 503, data: {code: "DirectoryUnavailable"}}});

    render(
        <Provider store={store}>
            <UserPickerInput allowsExternalUsers />
        </Provider>,
    );

    fireEvent.change(screen.getByPlaceholderText("user_picker.search_placeholder"), {
        target: {value: "Em"},
    });

    expect(await screen.findByText("user_picker.directory_unavailable")).toBeInTheDocument();
});

it("shows directory unavailable when field UserSearch returns 503", async () => {
    const store = configureStore({
        reducer: {[baseApi.reducerPath]: baseApi.reducer},
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware().concat(baseApi.middleware as Middleware),
    });
    request.mockResolvedValueOnce({error: {status: 503, data: {code: "DirectoryUnavailable"}}});

    render(
        <Provider store={store}>
            <UserPickerInput
                field={{
                    instanceId: "instance",
                    submissionId: "Start",
                    property: "Reviewer",
                }}
            />
        </Provider>,
    );

    fireEvent.change(screen.getByPlaceholderText("user_picker.search_placeholder"), {
        target: {value: "Em"},
    });

    expect(await screen.findByText("user_picker.directory_unavailable")).toBeInTheDocument();
});
