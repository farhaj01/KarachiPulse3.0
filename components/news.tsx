import { useCity } from "./context";
import { advisoryIcons, Badge, datePKT, timePKT } from "./ui";
import { advisories } from "@/data/feed";
import { projectById } from "@/data/projects";
export function News({ limit, category = "All" }: { limit?: number; category?: string }) {
  const { started, inspect } = useCity();
  return (
    <div className="news-list">
      {advisories
        .filter((a) => category === "All" || a.category === category)
        .slice(0, limit)
        .map((a) => {
          const Icon = advisoryIcons[a.category],
            date = new Date(started - a.minutes * 60000);
          return (
            <button key={a.title} onClick={() => inspect(projectById(a.project), a.segment)}>
              <span className={"tint severity-" + a.severity}>
                <Icon size={18} />
              </span>
              <div className="flex-1">
                <h3>{a.title}</h3>
                {!limit && <p>{a.detail}</p>}
                <small>
                  {a.category} ·{" "}
                  {started ? (!limit ? datePKT(date) + " · " : "") + timePKT(date) + " PKT" : "—"}
                </small>
              </div>
              {!limit && <Badge value={a.severity} />}
            </button>
          );
        })}
    </div>
  );
}
