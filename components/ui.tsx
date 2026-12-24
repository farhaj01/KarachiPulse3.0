import {
  X,
  AlertTriangle,
  Info,
  CircleAlert,
  TrafficCone,
  Zap,
  CarFront,
  Siren,
  CloudSun,
  Building2,
} from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { Severity } from "@/data/feed";
import type { Topic } from "@/lib/news";
export const topicIcons: Record<Topic, typeof Info> = {
  Traffic: CarFront,
  Roadworks: TrafficCone,
  Safety: Siren,
  Utilities: Zap,
  Weather: CloudSun,
  City: Building2,
};
export function Badge({ value }: { value: Severity }) {
  const Icon = value === "Low" ? Info : value === "Moderate" ? AlertTriangle : CircleAlert;
  return (
    <span className={"badge severity-" + value}>
      <Icon size={13} />
      {value}
    </span>
  );
}
export function Progress({ value, color = "var(--green)" }: { value: number; color?: string }) {
  return (
    <div
      className="meter"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Completion"
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: value + "%" }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        style={{ background: color }}
      />
    </div>
  );
}
export function Empty({ reset }: { reset: () => void }) {
  return (
    <div className="empty">
      <strong>No matches found</strong>
      <button className="link" onClick={reset}>
        Clear filters
      </button>
    </div>
  );
}
export function Selector({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
export function Dialog({
  title,
  children,
  close,
  drawer = false,
}: {
  title: string;
  children: React.ReactNode;
  close: () => void;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={drawer ? "drawer" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <motion.div
        initial={drawer ? { x: 50, opacity: 0 } : { y: 18, opacity: 0 }}
        animate={{ x: 0, y: 0, opacity: 1 }}
        transition={{ duration: 0.21 }}
        className="dialog-inner"
      >
        <div className="panel-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  );
}
export function timePKT(date: Date, seconds = false) {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
    timeZone: "Asia/Karachi",
  });
}
export function datePKT(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
}
/** Calendar date without a time, such as a report's publication date. */
export const dayMonth = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export function SampleTag() {
  return (
    <span className="sample-tag" title="Made-up example, not real information">
      Sample
    </span>
  );
}
