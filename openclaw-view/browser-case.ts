  it.each([1440, 390])("checks the opening view menu at %i px", async (width) => {
    const mobile = width === 390;
    await suite.withPage(
      { viewport: { width, height: mobile ? 844 : 900 }, reducedMotion: "reduce" },
      async ({ page }) => {
        const gateway = await installMockGateway(page, {
          sessionKey: key,
          sessions: [dashboardRow()],
          operatorScopes: ["operator.read", "operator.write"],
          featureMethods: [
            "board.get", "chat.metadata", "chat.startup", "sessions.patch",
            "sessions.list", "sessions.describe", "sessions.resolve", "sessions.subscribe",
          ],
          methodResponses: {
            "board.get": { sessionKey: key, revision: 1, tabs: [], widgets: [] },
          },
        });
        const phase = process.env.VIEW_PROOF;
        const capture = async (state: string) => {
          const { copyFile } = await import("node:fs/promises");
          const name = phase + "-" + width + "-" + state + ".png";
          const path = suite.artifactDir + "/" + name;
          await page.screenshot({ path, animations: "disabled" });
          await copyFile(path, process.env.RUNNER_TEMP + "/view-proof/" + name);
        };
        let step = "open chat";
        try {
          await page.goto(controlUiSessionUrl(suite.server.baseUrl, key, "chat"));
          const trigger = page.locator(".chat-header-session-menu__trigger:visible").first();
          await trigger.waitFor({timeout:25000});
          await page.locator(".sidebar-region__primary:visible").first().waitFor();
          step = "open menu";
          await trigger.click();
          const group = page.getByRole("menuitem", { name: mobile ? "Advanced" : "View", exact: true }).first();
          await group.waitFor({timeout:6000});
          step = "show " + (mobile ? "Advanced" : "View");
          if (mobile) {
            await group.click();
            await page.locator(".session-actions-page--advanced").waitFor({timeout:5000});
          } else {
            await group.focus();
            await group.press("ArrowRight");
            await page.locator('[data-value^="view:"]:visible').first().waitFor({timeout:5000});
          }
          const item = page.getByText("Open in Chat by default", {exact:false}).filter({visible:true}).first();
          step = "verify chat action";
          if (phase === "after") {
            await item.waitFor({timeout:5000});
          } else {
            expect(await item.count()).toBe(0);
          }
          await capture("menu");
          expect(await gateway.getRequests("sessions.patch")).toHaveLength(0);
          if (phase === "after") {
            step = "activate chat action";
            await item.click({timeout:4000});
            const write = await gateway.waitForRequest("sessions.patch",{ match:{boardFace:"chat"} });
            expect(write.params).toMatchObject({key, boardFace:"chat",expectedSessionId:sessionId});
            expect(write.params).not.toHaveProperty("boardPresentation");
            step = "check acknowledgement";
            await page.getByText("This session will open in Chat by default.",{exact:true}).waitFor({timeout:6000});
            await capture("saved");
          }
        } catch (error) {
          const menu = await page.locator('[role="menuitem"]:visible,[data-value]:visible,button:visible').evaluateAll(els => els.map(e=>e.getAttribute("aria-label") || e.getAttribute("data-value") || e.textContent?.trim()).filter(Boolean).slice(-32)).catch(()=>[]);
          console.log("VIEW CHECK",phase,width,step,menu.join("|"));
          await capture("failure").catch(()=>{});
          throw error;
        }
      },
    );
  });
