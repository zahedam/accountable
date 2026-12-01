import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

type RowMenuProps = { label: string; onEdit: () => void; onDelete: () => void };

export function RowMenu({ label, onEdit, onDelete }: RowMenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="icon-button"
          aria-label={`Actions for ${label}`}
          onClick={(event) => event.stopPropagation()}
        >
          <MoreHorizontal size={18} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu-content" align="end" sideOffset={4} onClick={(event) => event.stopPropagation()}>
          <DropdownMenu.Item className="menu-item" onSelect={onEdit}>
            <Pencil size={15} aria-hidden="true" /> Edit
          </DropdownMenu.Item>
          <DropdownMenu.Item className="menu-item danger" onSelect={onDelete}>
            <Trash2 size={15} aria-hidden="true" /> Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
