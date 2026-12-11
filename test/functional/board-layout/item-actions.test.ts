// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, test } from "vitest";

import createWrapper from "../../../lib/components/test-utils/selectors";
import { setupTest } from "../../utils";
import { DndPageObject } from "./dnd-page-object";

const boardWrapper = createWrapper().findBoard();
const boardItemHandle = (id: string) => boardWrapper.findItemById(id).findDragHandle().toSelector();
// Removed items are added to the palette, so the selector must not match palette items.
const boardItem = (id: string) => boardWrapper.find(`[data-item-id="${id}"]`).toSelector();

describe("items removal", () => {
  for (const isAsync of [true, false]) {
    const pageUrl = isAsync ? "dnd/engine-a2p-test-async" : "dnd/engine-a2p-test";
    test(
      `focus is transitioned after non-last item removal ${isAsync ? "with async onItemsChange" : ""}`,
      setupTest(`/index.html#/${pageUrl}`, DndPageObject, async (page) => {
        // Each removal must wait for the page to apply the items change,
        // otherwise the next removal is computed from stale items and restores the removed one.

        // Remove Widget F.
        await page.focus(boardItemHandle("F"));
        await page.keys(["Tab", "Enter", "Enter"]);
        await page.waitForExist(boardItem("F"), false);

        // Remove Widget J.
        await page.keys(["Tab", "Enter", "Enter"]);
        await page.waitForExist(boardItem("J"), false);

        // Remove Widget N.
        await page.keys(["Tab", "Enter", "Enter"]);
        await page.waitForExist(boardItem("N"), false);

        // Remove Widget G.
        await page.keys(["Tab", "Enter", "Enter"]);
        await page.waitForExist(boardItem("G"), false);

        await expect(page.getGrid()).resolves.toEqual([
          ["A", "B", "C", "D"],
          ["A", "B", "C", "D"],
          ["E", " ", "K", "H"],
          ["E", " ", "K", "H"],
          ["I", " ", "O", "L"],
          ["I", " ", "O", "L"],
          ["M", " ", " ", "P"],
          ["M", " ", " ", "P"],
        ]);
      }),
    );
  }

  test(
    "focus is transitioned after last item removal",
    setupTest("/index.html#/dnd/engine-a2p-test", DndPageObject, async (page) => {
      // Remove Widget P.
      await page.focus(boardItemHandle("P"));
      await page.keys(["Tab", "Enter", "Enter"]);
      await page.pause(200);

      // Remove Widget O.
      await page.keys(["Tab", "Enter", "Enter"]);
      await page.pause(200);

      // Remove Widget N.
      await page.keys(["Tab", "Enter", "Enter"]);
      await page.pause(200);

      // Remove Widget M.
      await page.keys(["Tab", "Enter", "Enter"]);
      await page.pause(200);

      // Remove Widget L.
      await page.keys(["Tab", "Enter", "Enter"]);
      await page.pause(200);

      await expect(page.getGrid()).resolves.toEqual([
        ["A", "B", "C", "D"],
        ["A", "B", "C", "D"],
        ["E", "F", "G", "H"],
        ["E", "F", "G", "H"],
        ["I", "J", "K", " "],
        ["I", "J", "K", " "],
      ]);
    }),
  );

  test(
    "tab order is remains linear after removing an item in the middle",
    setupTest("/index.html#/dnd/engine-a2p-test", DndPageObject, async (page) => {
      // Remove Widget F.
      await page.focus(boardItemHandle("F"));
      await page.keys(["Tab", "Enter", "Enter"]);
      await page.pause(200);

      // Focus drag handle of the item that follows Widget E.
      await page.focus(boardItemHandle("E"));
      await page.keys(["Tab", "Tab", "Tab"]);

      await expect(page.isFocused(boardItemHandle("J"))).resolves.toBe(true);
    }),
  );

  test(
    "focus is transitioned correctly when delete confirmation dialog is required",
    setupTest("index.html#/with-app-layout/integ", DndPageObject, async (page) => {
      // Remove Widget 5.
      await page.focus(boardItemHandle("5"));
      await page.keys(["Tab", "Enter", "Enter", "Tab", "Tab", "Enter"]);
      await page.pause(200);

      await expect(page.isExisting(boardItemHandle("5"))).resolves.toBe(false);
      await expect(page.isFocused(boardItemHandle("8"))).resolves.toBe(true);
    }),
  );
});

describe("items reordering", () => {
  test(
    "input content is preserved after reordering",
    setupTest("/index.html#/dnd/engine", DndPageObject, async (page) => {
      const input = await boardWrapper.findItemById("5").find("[data-testid='input-field']").getElement();

      expect(await page.getValue(input)).toBe("");

      await page.setValue(input, "test content");

      expect(await page.getValue(input)).toBe("test content");

      await page.dragAndDropTo(
        boardWrapper.findItemById("5").findDragHandle().toSelector(),
        boardWrapper.findItemById("6").findDragHandle().toSelector(),
      );

      expect(await page.getValue(input)).toBe("test content");
    }),
  );
});
