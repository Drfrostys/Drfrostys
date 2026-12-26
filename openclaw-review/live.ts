import { writeFile } from "node:fs/promises";
import { webkit, type Browser, type Page } from "playwright";
import { expect, it } from "vitest";
import { ensureGatewayOwnerProfile } from "../../../src/state/user-profiles.ts";
import type { OpenClawTestInstance } from "../../../test/helpers/openclaw-test-instance.ts";
import { waitForControlUiGatewayReady } from "../test-helpers/control-ui-e2e-readiness.ts";
import { controlUiSessionUrl } from "../test-helpers/control-ui-e2e.ts";
import { selectChatLayoutAction } from "../test-helpers/chat-layout-menu.ts";
import { rasterizeProofAnnotations } from "../test-helpers/proof-annotations.ts";
import { assertServedUi, pairFixture } from "./chat-lifecycle.test-support.ts";
import {
  createChatGatewayFixture,
  createChatGatewayInstance,
} from "./chat-real-gateway.test-support.ts";
import { createControlUiE2eSuite } from "./control-ui-e2e-suite.test-support.ts";

let instance: OpenClawTestInstance;
const { resources, getClient } = createChatGatewayFixture(() => instance);
const suite = createControlUiE2eSuite({
  name: "Shared session opening view on a loopback Gateway",
  startServerBeforeBrowser: true,
  setupTimeoutMs: 180000,
  resources,
  async startServer() {
    instance = await createChatGatewayInstance({
      name: "view-proof",
      provider: "fixture",
      identity: "Study group",
      model: "unused",
      baseUrl: "http://127.0.0.1:9/v1",
      apiKey: "synthetic-unused-key",
      models: [{ id: "unused", name: "Offline fixture" }],
      entrypoint: ["dist/index.js"],
      config: { update: { checkOnStart: false }, browser: { enabled: false } },
    });
    try {
      ensureGatewayOwnerProfile("Test viewer", { env: instance.env });
      await instance.startGateway();
      return {
        baseUrl: "http://127.0.0.1:" + instance.port + "/",
        close: () => instance.cleanup(),
      };
    } catch (error) {
      await instance.cleanup();
      throw error;
    }
  },
});

const dir = process.env.RUNNER_TEMP + "/session-view/";
const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const title = "Open in Chat by default";
const anchor = "agent:main:reading";
const boardSelector = "openclaw-board-view:visible";
const chatSelector = ".chat-pane-cache__pane--active .sidebar-region__primary:visible";
const step = (name: string) => console.log("VIEW-STEP", name);

async function frame(page: Page, name: string, mark?: string) {
  const image = await page.screenshot({ path: dir + name + ".png", animations: "disabled" });
  if (!mark) return;
  const viewport = page.viewportSize()!;
  const item = page.getByText(title, { exact: false }).filter({ visible: true }).first();
  const bounds = await item.evaluate((node) => {
    const row = node.closest("button,[role=menuitem]") ?? node;
    const target = row.closest(".session-actions-page--advanced section") || row;
    const { x, y, width, height } = target.getBoundingClientRect();
    return { x, y, width, height };
  });
  const marked = await rasterizeProofAnnotations(suite.browser, {
    viewport,
    scale: 1,
    image,
    annotations: [
      {
        kind: "outline",
        rect: bounds,
        text: mark,
        color: "#00746e",
        labelAt: {
          x: viewport.width === 390 ? 14 : Math.max(12, bounds.x - 284),
          y: Math.max(15, bounds.y - 90),
        },
      },
    ],
  });
  await writeFile(dir + name + "-marked.png", marked);
}

async function enter(browser: Browser, work: (page: Page) => Promise<void>) {
  const ctx = await browser.newContext({
    viewport: desktop,
    reducedMotion: "reduce",
    colorScheme: "light",
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  try {
    step("pair");
    await pairFixture(page, instance);
    await work(page);
  } catch (error) {
    const facts = await page
      .evaluate(() => ({
        view: location.pathname.split("/")[1],
        buttons: [...document.querySelectorAll('button,[role="menuitem"],[role="tab"]')]
          .filter((e) => e.getClientRects().length)
          .map((e) =>
            (e.getAttribute("aria-label") || e.getAttribute("title") || e.textContent || "").trim(),
          )
          .filter(
            (t) =>
              t.length < 50 &&
              /panel|dashboard|view|chat|close|menu|restore|save|tab|default|focus|expand|session/i.test(
                t,
              ),
          )
          .slice(0, 35),
        rows: document.querySelectorAll(".sidebar-recent-session").length,
        dashboard: document.querySelectorAll("openclaw-board-view").length,
      }))
      .catch(() => ({}));
    step("failed " + String(error).split("\n")[0]?.slice(0, 220));
    step("state " + JSON.stringify(facts));
    throw error;
  } finally {
    await ctx.close();
  }
}

async function fromList(page: Page, key: string) {
  step("open session list");
  await page.goto(controlUiSessionUrl(suite.server.baseUrl, anchor));
  await waitForControlUiGatewayReady(page);
  await assertServedUi(page, suite.server.baseUrl);
  const row = page.locator(
    '.sidebar-recent-session[data-session-key="' + key + '"] a.sidebar-recent-session__link',
  );
  step("click listed session");
  const before = page.url();
  await row.first().click();
  await page.waitForURL((url) => url.href !== before && url.pathname.startsWith("/chat/"));
  step("verify target session");
  const label = "Project notes " + key.split("-").at(-1);
  const active = page.locator(".chat-pane-cache__pane--active");
  await active
    .getByText(label, { exact: true })
    .or(active.locator('[aria-label*="' + label + '"]'))
    .filter({ visible: true })
    .first()
    .waitFor();
}

async function closeBoard(page: Page) {
  const board = page.locator(boardSelector).first();
  await board.waitFor();
  const chat = page.locator(chatSelector).first();
  await chat.waitFor({ state: "hidden" });
  step("close initial Dashboard");
  const close = page.getByRole("button", { name: /^Close dashboard$/i }).first();
  if (!(await close.isVisible())) {
    step("restore split from expanded Dashboard");
    await selectChatLayoutAction(page, "Restore split");
    await chat.waitFor();
    if (!(await close.isVisible())) {
      step("swap Dashboard into side tab");
      await selectChatLayoutAction(page, "Swap Chat and Dashboard");
    }
  }
  step("close dashboard");
  await close.click();
  await board.waitFor({ state: "hidden" });
  await chat.waitFor();
}
async function menu(page: Page, mobile: boolean) {
  await page.locator(".chat-header-session-menu__trigger:visible").first().click();
  const group = page
    .getByRole("menuitem", { name: mobile ? "Advanced" : "View", exact: true })
    .first();
  await group.waitFor();
  if (mobile) await group.click();
  else {
    await group.focus();
    await group.press("ArrowRight");
  }
  const section = page.getByText("Default for everyone", { exact: true }).filter({ visible: true });
  if (mobile) await section.first().waitFor();
}
async function action(page: Page, mobile: boolean) {
  step(mobile ? "phone action" : "desktop action");
  await menu(page, mobile);
  const item = page.getByText(title, { exact: false }).filter({ visible: true }).first();
  await item.waitFor();
  if (mobile) {
    expect(await item.evaluate((n) => n.closest("section")?.querySelector("h3")?.textContent)).toBe(
      "Default for everyone",
    );
  } else {
    await page
      .getByText("Used when anyone opens this session.", { exact: false })
      .filter({ visible: true })
      .first()
      .waitFor();
    const note = page
      .getByText("Stored in this browser only.", { exact: true })
      .filter({ visible: true });
    if (await note.count())
      expect((await note.first().boundingBox())!.y).toBeLessThan((await item.boundingBox())!.y);
  }
  return item;
}

async function scenario(browser: Browser, variant: string) {
  const key = "agent:main:shared-" + variant;
  const mobile = variant === "phone",
    recovery = variant === "desktop";
  const client = getClient();
  step("create " + variant);
  const { sessionId } = await client.request<{ sessionId: string }>("sessions.create", {
    key,
    agentId: "main",
    label: "Project notes " + variant,
  });
  await client.request("sessions.patch", {
    key,
    boardFace: "dashboard",
    boardPresentation: "expanded",
    expectedSessionId: sessionId,
  });
  async function saved(face: string) {
    const { sessions } = await client.request<{ sessions: any[] }>("sessions.list", {});
    const row = sessions.find((r) => r.key === key);
    expect(row?.boardFace).toBe(face);
    expect(row?.boardPresentation).toBe("expanded");
  }
  await saved("dashboard");
  let writes = 0;
  await enter(browser, async (page) => {
    // Hold just the first save in the recovery case. Retry goes through to the real server.
    let refuse: (() => void) | undefined;
    let firstWrite: Record<string, unknown> | undefined;
    await page.routeWebSocket("ws://127.0.0.1:" + instance.port + "/**", (socket) => {
      const server = socket.connectToServer();
      server.onMessage((msg) => socket.send(msg));
      socket.onMessage((msg) => {
        const req = JSON.parse(msg.toString());
        if (
          req.method === "sessions.patch" &&
          req.params?.key === key &&
          req.params?.boardFace === "chat"
        ) {
          writes++;
          firstWrite = req.params;
          if (recovery && writes === 1) {
            refuse = () =>
              socket.send(
                JSON.stringify({
                  type: "res",
                  ok: false,
                  id: req.id,
                  error: { code: "UNAVAILABLE", message: "Temporary save failure" },
                }),
              );
            return;
          }
        }
        server.send(msg);
      });
    });
    step("open saved Dashboard with no layout override");
    await page.goto(controlUiSessionUrl(suite.server.baseUrl, key, "dashboard"));
    await waitForControlUiGatewayReady(page);
    await assertServedUi(page, suite.server.baseUrl);
    await page.locator(boardSelector).first().waitFor();
    await saved("dashboard");
    if (recovery) await frame(page, "expanded");
    await closeBoard(page);
    await saved("dashboard");
    if (mobile) {
      await page.setViewportSize(phone);
      await page.locator(".agent-chat__header--mobile:visible").first().waitFor();
    }
    let item = await action(page, mobile);
    expect(writes).toBe(0);
    if (variant !== "webkit") await frame(page, variant, "Shared setting");
    else await frame(page, variant);
    await item.click();
    if (recovery) {
      await page
        .getByRole("menuitem", { name: "View", exact: true })
        .first()
        .waitFor({ state: "hidden" });
      step("pending save");
      await expect.poll(() => typeof refuse).toBe("function");
      await menu(page, false);
      await page
        .getByText("Saving default", { exact: false })
        .filter({ visible: true })
        .first()
        .waitFor();
      await frame(page, "saving");
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      refuse!();
      step("retryable failure");
      const notice = page.locator('.chat-topbar-notices [role="alert"]').first();
      await notice.waitFor();
      await saved("dashboard");
      item = await action(page, false);
      await frame(page, "retry");
      await item.click();
    }
    step("confirm actual save");
    await page
      .getByText("This session will open in Chat by default.", { exact: true })
      .first()
      .waitFor();
    expect(writes).toBe(recovery ? 2 : 1);
    expect(firstWrite?.expectedSessionId).toBe(sessionId);
    expect(firstWrite).not.toHaveProperty("boardPresentation");
    await saved("chat");
    if (recovery) {
      await page
        .locator('.chat-topbar-notices [role="alert"]')
        .first()
        .waitFor({ state: "hidden" });
      await frame(page, "saved");
    }
  });
  await enter(browser, async (page) => {
    step("fresh context");
    await fromList(page, key);

    await page.locator(chatSelector).first().waitFor();
    await page.locator(boardSelector).first().waitFor({ state: "hidden" });
    step("check saved status");
    await menu(page, false);
    await page.locator('[data-menu-status="chat-default"]:visible').first().waitFor();
    if (recovery) await frame(page, "reopened");
    await saved("chat");
  });
  // A Chat visit can persist a personal split layout. Use a viewer without that
  // preference to verify the shared presentation, with no URL layout override.
  await enter(browser, async (page) => {
    step("explicit dashboard in a third context " + variant);
    await page.goto(controlUiSessionUrl(suite.server.baseUrl, key, "dashboard"));
    await waitForControlUiGatewayReady(page);
    await page.locator(boardSelector).first().waitFor();
    step("check expanded layout on explicit Dashboard navigation " + variant);
    await page.locator(chatSelector).first().waitFor({ state: "hidden" });
    await saved("chat");
    if (recovery) await frame(page, "retained");
  });
  step(variant + " passed");
}

suite.define(() => {
  it.each(["desktop", "phone", "webkit"])(
    "saves on %s and reopens from the list",
    async (kind) => {
      if (kind === "desktop")
        await getClient().request("sessions.create", {
          key: anchor,
          agentId: "main",
          label: "Reading list",
        });
      const browser = kind === "webkit" ? await webkit.launch() : suite.browser;
      try {
        await scenario(browser, kind);
      } finally {
        if (kind === "webkit") await browser.close();
      }
    },
    240000,
  );
});
