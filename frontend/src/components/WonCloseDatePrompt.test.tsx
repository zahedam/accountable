// F11: the prompt shows only for a won deal with a future close date; Keep changes nothing; Set to today sends today (concern 6).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WonCloseDatePrompt, needsCloseDatePrompt } from "./WonCloseDatePrompt";

test("only a won deal with a future close date needs the prompt", () => {
  const today = "2026-11-18";
  expect(needsCloseDatePrompt({ stage: "Won", close_date: "2027-01-15" }, today)).toBe(true);
  expect(needsCloseDatePrompt({ stage: "Won", close_date: "2026-11-18" }, today)).toBe(false);
  expect(needsCloseDatePrompt({ stage: "Won", close_date: "2026-10-01" }, today)).toBe(false);
  expect(needsCloseDatePrompt({ stage: "Negotiation", close_date: "2027-01-15" }, today)).toBe(false);
});

test("the prompt names the date and offers Keep and Set to today", async () => {
  const onKeep = vi.fn();
  const onSetToday = vi.fn();
  render(<WonCloseDatePrompt closeDate="2027-01-15" onKeep={onKeep} onSetToday={onSetToday} />);
  expect(screen.getByText("Close date is 15 Jan 2027. Set it to today?")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Keep" }));
  expect(onKeep).toHaveBeenCalledTimes(1);
  expect(onSetToday).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Set to today" }));
  expect(onSetToday).toHaveBeenCalledTimes(1);
});
