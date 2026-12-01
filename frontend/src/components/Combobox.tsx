// A searchable picker: type to filter, then choose with the mouse or the arrow keys and Enter.
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type ComboboxOption = { id: number; label: string; detail?: string | null };

type ComboboxProps = {
  id?: string;
  value: ComboboxOption | null;
  options: ComboboxOption[];
  onQueryChange: (query: string) => void;
  onChange: (option: ComboboxOption | null) => void;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  clearLabel?: string;
};

export function Combobox({
  id,
  value,
  options,
  onQueryChange,
  onChange,
  placeholder,
  clearLabel = "Clear",
  ...aria
}: ComboboxProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(value?.label ?? "");
  const [highlighted, setHighlighted] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(value?.label ?? "");
  }, [value]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) {
        setOpen(false);
        setText(value?.label ?? "");
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [value]);

  const choose = (option: ComboboxOption) => {
    onChange(option);
    setText(option.label);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlighted((index) => Math.min(index + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && open && options[highlighted]) {
      event.preventDefault();
      choose(options[highlighted]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className="combobox" ref={wrapper}>
      <input
        id={id}
        className="input"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        onFocus={() => {
          setOpen(true);
          onQueryChange("");
        }}
        onChange={(event) => {
          setText(event.target.value);
          setHighlighted(0);
          setOpen(true);
          onQueryChange(event.target.value);
        }}
        onKeyDown={onKeyDown}
        {...aria}
      />
      {value && (
        <button
          type="button"
          className="icon-button combobox-clear"
          aria-label={clearLabel}
          onClick={() => {
            onChange(null);
            setText("");
          }}
        >
          <X size={16} />
        </button>
      )}
      {open && (
        <ul className="combobox-list" id={listId} role="listbox">
          {options.length === 0 ? (
            <li className="combobox-option muted" aria-disabled="true">
              No matches
            </li>
          ) : (
            options.map((option, index) => (
              <li
                key={option.id}
                role="option"
                aria-selected={index === highlighted}
                className="combobox-option"
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(option);
                }}
                onMouseEnter={() => setHighlighted(index)}
              >
                <span>{option.label}</span>
                {option.detail && <small>{option.detail}</small>}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
