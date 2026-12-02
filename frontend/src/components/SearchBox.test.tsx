// F7: the search waits 250 ms after typing stops (R22).
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SearchBox } from "./SearchBox";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("searches once, 250 ms after the last keystroke", () => {
  const onSearch = vi.fn();
  render(<SearchBox value="" onSearch={onSearch} placeholder="Search deals" />);
  const input = screen.getByRole("searchbox", { name: "Search deals" });

  fireEvent.change(input, { target: { value: "ac" } });
  act(() => vi.advanceTimersByTime(200));
  fireEvent.change(input, { target: { value: "acme" } });
  act(() => vi.advanceTimersByTime(249));
  expect(onSearch).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(onSearch).toHaveBeenCalledTimes(1);
  expect(onSearch).toHaveBeenCalledWith("acme");
});

test("follows the value when it changes from outside", () => {
  const onSearch = vi.fn();
  const { rerender } = render(<SearchBox value="acme" onSearch={onSearch} placeholder="Search deals" />);
  rerender(<SearchBox value="" onSearch={onSearch} placeholder="Search deals" />);
  expect(screen.getByRole("searchbox")).toHaveValue("");
  act(() => vi.advanceTimersByTime(500));
  expect(onSearch).not.toHaveBeenCalled();
});
