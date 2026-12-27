"use client";

import { useState } from "react";
import styles from "./TagPicker.module.css";

type Props = {
  name: "branch_tags" | "interest_tags";
  label: string;
  options: readonly string[];
  initial?: string[];
};

export default function TagPicker({ name, label, options, initial = [] }: Props) {
  const [selected, setSelected] = useState(initial);
  function change(option: string, checked: boolean) {
    if (!checked) setSelected(selected.filter((v) => v !== option));
    else if (option === "All Branches") setSelected([option]);
    else setSelected([...selected.filter((v) => v !== "All Branches"), option]);
  }

  return (
    <details className={styles.picker}>
      <summary>{label} <span>{selected.length ? `(${selected.length})` : "(optional)"}</span></summary>
      {name === "branch_tags" && <p>Choose all relevant branches. These tags do not restrict who can apply.</p>}
      <div className={styles.choices}>
        {options.map((option) => (
          <label key={option}>
            <input type="checkbox" name={name} value={option} checked={selected.includes(option)}
              onChange={(event) => change(option, event.target.checked)} />
            {option}
          </label>
        ))}
      </div>
    </details>
  );
}
