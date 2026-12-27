import { displayType, labels, type NewPostingType } from "@/lib/posting-tags";
import styles from "./PostingTags.module.css";

type Props = { type: string; branches?: string[]; interests?: string[] };

export default function PostingTags({ type, branches = [], interests = [] }: Props) {
  const kind = displayType(type) as NewPostingType;
  return (
    <span className={styles.tags}>
      <span className={styles[kind]}>{labels[kind] ?? "Other"}</span>
      {branches.map((name) => <span key={name} title="Relevant branch">{name}</span>)}
      {interests.filter((name) => !branches.includes(name)).map((name) => (
        <span className={styles.interest} key={name} title="Interest">{name}</span>
      ))}
    </span>
  );
}
