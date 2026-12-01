// F8: an empty search says so plainly, with a way forward (R27).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RecordTablePage } from "./RecordTablePage";

const baseState = { q: "zz", sort: "name", order: "asc" as const, page: 1, pageSize: 25, filter: "" };

test("no matches offers to clear the search", async () => {
  const update = vi.fn();
  render(
    <RecordTablePage
      title="Contacts"
      pluralNoun="contacts"
      addLabel="Add contact"
      onAdd={() => {}}
      state={baseState}
      update={update}
      total={0}
      isLoading={false}
      error={null}
      table={<table />}
    />,
  );
  expect(screen.getByText("No contacts match 'zz'.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(update).toHaveBeenCalledWith({ q: "" });
});

test("an empty table invites adding the first record", async () => {
  const onAdd = vi.fn();
  render(
    <RecordTablePage
      title="Contacts"
      pluralNoun="contacts"
      addLabel="Add contact"
      onAdd={onAdd}
      state={{ ...baseState, q: "" }}
      update={() => {}}
      total={0}
      isLoading={false}
      error={null}
      table={<table />}
    />,
  );
  expect(screen.getByText("No contacts yet. Add the first one to get started.")).toBeInTheDocument();
  const addButtons = screen.getAllByRole("button", { name: /Add contact/ });
  await userEvent.click(addButtons[addButtons.length - 1]);
  expect(onAdd).toHaveBeenCalled();
});
