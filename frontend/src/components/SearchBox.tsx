import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export const SEARCH_DELAY_MS = 250;

type SearchBoxProps = {
  value: string;
  onSearch: (value: string) => void;
  placeholder: string;
  label?: string;
};

/** Waits 250 ms after typing stops before searching (R22). */
export function SearchBox({ value, onSearch, placeholder, label }: SearchBoxProps) {
  const [text, setText] = useState(value);
  const lastSent = useRef(value);

  // Follow the URL when it changes from outside (back button, "Clear search").
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === lastSent.current) return;
    const timer = window.setTimeout(() => {
      lastSent.current = text;
      onSearch(text);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <label className="search-box">
      <Search size={16} aria-hidden="true" />
      <span className="visually-hidden">{label ?? placeholder}</span>
      <input
        type="search"
        value={text}
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
      />
    </label>
  );
}
