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
          const image = await page.screenshot({ path, animations: "disabled" });
          await copyFile(path, process.env.RUNNER_TEMP + "/view-proof/" + name);
          if (state !== "menu") return;
          const { rasterizeProofAnnotations } = await import("../test-helpers/proof-annotations.ts");
          const { writeFile } = await import("node:fs/promises");
          const targets = phase === "before"
            ? (mobile ? page.locator(".session-actions-page--advanced .session-actions-page__group:visible").first() : page.locator('[data-value^="view:"]:visible'))
            : page.getByText("Open in Chat by default", {exact:false}).filter({visible:true}).first();
          const boxes = await targets.evaluateAll(nodes => nodes.map(node => {
            const control = node.closest("button") || node;
            const { x, y, right, bottom } = control.getBoundingClientRect();
            return {x, y, right, bottom};
          }));
          expect(boxes.length).toBeGreaterThan(0);
          const viewport = page.viewportSize()!;
          const x = Math.max(3, Math.min(...boxes.map(b => b.x)) - 3);
          const y = Math.max(3, Math.min(...boxes.map(b => b.y)) - 3);
          const right = Math.min(viewport.width - 3, Math.max(...boxes.map(b => b.right)) + 3);
          const bottom = Math.min(viewport.height - 3, Math.max(...boxes.map(b => b.bottom)) + 3);
          const labelAt = {
            x: mobile ? 18 : (x >= 305 ? x - 290 : Math.min(right + 12, viewport.width - 275)),
            y: mobile ? (y >= 96 ? y - 83 : Math.min(viewport.height - 90, bottom + 12)) : Math.min(viewport.height - 90, y)
          };
          const marked = await rasterizeProofAnnotations(suite.browser,{
            viewport, scale:await page.evaluate(()=>devicePixelRatio), image,
            annotations:[{
              kind:"outline",rect:{x,y,width:right-x,height:bottom-y},
              labelAt, text:phase === "before" ? "No Chat default" : "Restore Chat",
              color:phase === "before" ? "#DC5728" : "#00746E",
            }]
          });
          const markedName = name.replace("-menu.png","-marked.png");
          await writeFile(suite.artifactDir + "/" + markedName,marked);
          await writeFile(process.env.RUNNER_TEMP + "/view-proof/" + markedName,marked);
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
