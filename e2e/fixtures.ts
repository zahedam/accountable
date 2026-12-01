// Every end-to-end test imports `test` and `expect` from here.
// A test fails if the browser logs a console error or throws (R8, criterion 8).
import { test as base, expect } from "@playwright/test";

export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use(errors);
      expect(errors, "The browser console logged errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
