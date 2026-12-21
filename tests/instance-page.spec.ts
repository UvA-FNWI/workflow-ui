import AxeBuilder from "@axe-core/playwright";
import {expect, type Page, test} from "@playwright/test";

import type {InstancePage} from "../src/store/api/types/instances";
import {formSubmitted} from "./data/formSubmitted";

const url = "/instance/form-submitted/pages/Result";
const api = "**/WorkflowInstances/form-submitted/Pages/Result";
const result: InstancePage = {
    layout: "FullScreen",
    title: {en: "Your thesis grade is", nl: "Jouw scriptie is beoordeeld met een"},
    highlight: {en: "7.5", nl: "7,5"},
    message: {en: "Congratulations!", nl: "Gefeliciteerd!"},
    buttons: [
        {
            label: {en: "View assessment", nl: "Bekijk beoordeling"},
            url: "/instance/form-submitted",
            intent: "Primary",
        },
    ],
    animations: ["Confetti", "Graduation"],
};

function mockResult(page: Page, overrides: Partial<InstancePage> = {}) {
    return page.route(api, (route) => route.fulfill({json: {...result, ...overrides}}));
}

async function graduationSource(page: Page) {
    const artwork = page.locator('[data-animation="Graduation"] img');
    await expect(artwork).toBeVisible();
    return artwork.evaluate(async (image: HTMLImageElement) => {
        await image.decode();
        return image.currentSrc;
    });
}

test("shows the Dutch grade, plays both effects and links back to the instance", async ({page}) => {
    await page.addInitScript(() => localStorage.setItem("i18nextLng", "nl"));
    await mockResult(page);
    await page.goto(url);
    await expect(page.getByRole("heading", {name: /Jouw scriptie.*7,5/})).toBeVisible();
    await expect(page.getByText("Gefeliciteerd!")).toBeVisible();
    await expect(page.locator('[data-animation="Confetti"]')).toHaveCount(1);
    expect(await graduationSource(page)).toContain("graduation.svg");
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(page.locator('[data-animation="Confetti"] > *').first()).not.toHaveCSS(
        "animation-name",
        "none",
    );
    const link = page.getByRole("link", {name: "Bekijk beoordeling"});
    await expect(link).toHaveAttribute("href", "/instance/form-submitted");
    await link.click();
    await expect(page).toHaveURL(/\/instance\/form-submitted$/);
    await expect(page.getByRole("heading", {level: 1})).toBeVisible();
    await expect(page.locator('a[href*="/pages/"]')).toHaveCount(0);
    await expect(page.locator("[data-animation]")).toHaveCount(0);
});

test("selecting the result keeps the artwork out of the selection and behind the grade", async ({
    page,
}) => {
    await page.emulateMedia({reducedMotion: "reduce"});
    await mockResult(page);
    await page.goto(url);
    const heading = page.getByRole("heading", {name: /Your thesis grade is.*7.5/});
    await heading.click();
    await page.keyboard.press("ControlOrMeta+a");

    const artwork = page.locator('[data-animation="Graduation"] img');
    expect(await page.evaluate(() => window.getSelection()?.toString())).toContain("7.5");
    expect(await artwork.evaluate((img) => window.getSelection()?.containsNode(img, true))).toBe(
        false,
    );

    const selectedGrade = await heading.screenshot();
    await page.locator("section > [aria-hidden=true]").evaluate((effects) => {
        effects.style.visibility = "hidden";
    });
    expect(await heading.screenshot()).toEqual(selectedGrade);
});

test("uses exactly the supplied animation list, independently of the displayed value", async ({
    page,
}) => {
    await mockResult(page, {animations: ["Confetti"]});
    await page.goto(url);
    await expect(page.getByRole("link", {name: "View assessment"})).toBeVisible();
    await expect(page.locator('[data-animation="Confetti"]')).toHaveCount(1);
    await expect(page.locator('[data-animation="Graduation"]')).toHaveCount(0);
    await mockResult(page, {
        animations: [],
        message: {en: "Please try again", nl: "Probeer het opnieuw"},
        footer: {en: "Contact your supervisor.", nl: "Neem contact op met je begeleider."},
    });
    await page.reload();
    await expect(page.getByText("Please try again")).toBeVisible();
    await expect(page.getByText("Contact your supervisor.")).toBeVisible();
    await expect(page.locator("[data-animation]")).toHaveCount(0);
});

test("renders a page without a grade and treats template output as plain text", async ({page}) => {
    const confirmation: InstancePage = {
        layout: "Normal",
        title: {en: "Submitted", nl: "Ingediend"},
        message: {en: "<b>Project</b> was received", nl: "<b>Project</b> is ontvangen"},
        buttons: [
            {
                label: {en: "View requests", nl: "Bekijk aanvragen"},
                url: "/requests?state=open#latest",
                intent: "Primary",
            },
        ],
        animations: [],
    };
    await page.route("**/WorkflowInstances/form-submitted/Pages/Confirmation", (route) =>
        route.fulfill({json: confirmation}),
    );
    await page.goto("/instance/form-submitted/pages/Confirmation?version=test");
    await expect(page.getByRole("heading", {name: "Submitted"})).toBeVisible();
    await expect(page.getByText(confirmation.message.en, {exact: true})).toBeVisible();
    await expect(page.getByRole("link", {name: "View requests"})).toHaveAttribute(
        "href",
        "/requests?state=open&version=test#latest",
    );
    await expect(page.locator("[data-animation]")).toHaveCount(0);
});

test("follows a workflow action redirect to a buttonless page with normal navigation", async ({
    page,
}) => {
    const confirmation: InstancePage = {
        layout: "Normal",
        title: {en: "Approved", nl: "Goedgekeurd"},
        message: {en: "We saved your decision.", nl: "Je keuze is opgeslagen."},
        footer: {en: "You can close this tab.", nl: "Je kunt dit tabblad sluiten."},
        buttons: [],
        animations: [],
    };
    const destination = "/instance/form-submitted/pages/Confirmation";
    await page.route("**/Actions", (route) =>
        route.fulfill({
            json: {type: "Execute", instance: formSubmitted, result: {redirectUrl: destination}},
        }),
    );
    await page.route("**/WorkflowInstances/form-submitted/Pages/Confirmation", (route) =>
        route.fulfill({json: confirmation}),
    );
    await page.goto("/instance/form-submitted?version=review");
    await page.getByRole("button", {name: "Approve", exact: true}).click();
    await page.getByRole("dialog").getByRole("button", {name: "Confirm"}).click();
    await expect(page).toHaveURL(destination + "?version=review");
    await expect(page.getByRole("navigation")).toBeVisible();
    const card = page.getByRole("region", {name: "Approved"});
    await expect(card).toContainText("We saved your decision.");
    await expect(card).toContainText("You can close this tab.");
    await expect(card.getByRole("link")).toHaveCount(0);
    await expect(card.getByRole("button")).toHaveCount(0);
});

test("stacks links in keyboard order on mobile and keeps the workflow version internal", async ({
    page,
}) => {
    await page.setViewportSize({width: 320, height: 480});
    await page.emulateMedia({reducedMotion: "reduce"});
    const buttons: InstancePage["buttons"] = [
        ...result.buttons,
        {
            label: {en: "Open the student support portal", nl: "Open het studentenportaal"},
            url: "https://example.org/status?ref=123#case",
            intent: "Secondary",
        },
        {
            label: {en: "View requests", nl: "Bekijk aanvragen"},
            url: "/requests?version=other#all",
            intent: "Secondary",
        },
    ];
    await mockResult(page, {buttons});
    await page.goto(url + "?version=test");
    const links = page.getByRole("main").getByRole("link");
    await expect(links).toHaveText(buttons.map(({label}) => label.en));
    await expect(links.first()).toHaveAttribute("href", "/instance/form-submitted?version=test");
    await expect(links.nth(1)).toHaveAttribute("href", buttons[1].url);
    await expect(links.last()).toHaveAttribute("href", buttons[2].url);
    await expect(links.nth(1)).not.toHaveCSS(
        "background-color",
        await links.first().evaluate((el) => getComputedStyle(el).backgroundColor),
    );
    await links.first().focus();
    await page.keyboard.press("Tab");
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(links.last()).toBeFocused();
    await expect(links.last()).toBeInViewport();
    const boxes = await links.evaluateAll((elements) =>
        elements.map((el) => el.getBoundingClientRect().toJSON()),
    );
    expect(boxes[0].bottom).toBeLessThan(boxes[1].top);
    expect(boxes[1].bottom).toBeLessThan(boxes[2].top);
    expect(boxes.every((box) => box.left >= 0 && box.right <= 320)).toBe(true);
    expect((await new AxeBuilder({page}).include("main").analyze()).violations).toEqual([]);
});

test("keeps the artwork still on a narrow screen with reduced motion", async ({page}) => {
    await page.setViewportSize({width: 320, height: 568});
    await page.emulateMedia({reducedMotion: "reduce"});
    await mockResult(page);
    await page.goto(url);
    await expect(page.getByRole("link", {name: "View assessment"})).toBeInViewport();
    expect(await graduationSource(page)).toContain("graduation-still.svg");
    expect(
        await page.locator("main").evaluate((main) => main.getAnimations({subtree: true}).length),
    ).toBe(0);
    expect(
        await page.locator("main").evaluate((main) => main.scrollWidth <= main.clientWidth),
    ).toBe(true);
    expect((await new AxeBuilder({page}).include("main").analyze()).violations).toEqual([]);
});

for (const status of [403, 404]) {
    test(`hides the result on a ${status} response`, async ({page}) => {
        await page.route(api, (route) =>
            route.fulfill({status, json: {message: "private details"}}),
        );
        await page.goto(url + "?version=review%2Fpages");
        await expect(page.getByRole("heading", {name: "This page is unavailable."})).toBeVisible();
        await expect(page.getByRole("button", {name: "Try again"})).toHaveCount(0);
        await expect(page.getByRole("link", {name: "Go to home page"})).toHaveAttribute(
            "href",
            "/?version=review%2Fpages",
        );
        await expect(page.getByText("private details")).toHaveCount(0);
        await expect(page.locator("[data-animation]")).toHaveCount(0);
    });
}

test("retries a failed request and keeps the selected workflow version", async ({page}) => {
    await mockResult(page);
    await page.route(api, (route) => route.abort(), {times: 1});
    await page.goto(url + "?version=test");
    await page.getByRole("button", {name: "Try again"}).click();
    await expect(page.getByRole("link", {name: "View assessment"})).toHaveAttribute(
        "href",
        "/instance/form-submitted?version=test",
    );
});
