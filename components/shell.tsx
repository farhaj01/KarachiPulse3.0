"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { MotionConfig, motion } from "framer-motion";
import {
  Sun,
  Moon,
  Globe,
  ChevronDown,
  Plus,
  LayoutDashboard,
  HardHat,
  CarFront,
  Landmark,
  MessageSquareWarning,
  Clock3,
  Pause,
  Play,
  Radio,
  Check,
  X,
  Menu,
} from "lucide-react";
import { advisories, simulatedTraffic } from "@/data/feed";
import { projectById, type Project } from "@/data/projects";
import {
  samples,
  ticketId,
  readRecords,
  toggleVote,
  type Records,
  type Report,
  type Complaint,
} from "@/data/complaints";
import { CityContext } from "./context";
import { advisoryIcons, timePKT } from "./ui";
import { Inspection } from "./inspection";
import { ReportForm, Ticket } from "./complaints";

const nav = [
  { href: "/", name: "Overview", Icon: LayoutDashboard },
  { href: "/projects", name: "Projects", Icon: HardHat },
  { href: "/traffic", name: "Traffic & News", Icon: CarFront },
  { href: "/leadership", name: "Leadership", Icon: Landmark },
  { href: "/complaints", name: "Complaints", Icon: MessageSquareWarning },
];
type Overlay =
  | { kind: "report"; location?: string }
  | { kind: "ticket"; id: string }
  | { kind: "project"; project: Project; segment?: number };
const key = "kp-records-v1";
function Time() {
  const [date, set] = useState<Date>();
  useEffect(() => {
    const tick = () => set(new Date());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="date">
      <Clock3 size={15} />
      {date ? timePKT(date, true) : "--:--:--"} PKT
    </span>
  );
}
function Ticker({ open, speed }: { open: (p: Project, i: number) => void; speed: number }) {
  const [paused, pause] = useState(false);
  return (
    <div className="ticker">
      <div className="wrap flex items-center h-full gap-4">
        <span className="live">
          <Radio size={17} strokeWidth={2.3} /> Live Updates <span className="demo-tag">Demo</span>
        </span>
        <div className="ticker-window">
          <div className="ticker-scroll" style={{ animationPlayState: paused ? "paused" : undefined }}>
            {[0, 1].map((copy) => (
              <div key={copy} className="ticker-strip" aria-hidden={!!copy}>
                {advisories.map((a, i) => {
                  const Icon = advisoryIcons[a.category];
                  return (
                    <button
                      tabIndex={copy ? -1 : 0}
                      key={a.title}
                      onClick={() => open(projectById(a.project), a.segment)}
                    >
                      <Icon
                        size={16}
                        style={{ color: ["#fbb833", "#40b3ff", "#ff7078", "#1cdca5"][i % 4] }}
                      />
                      {a.title}
                      {i === 0 ? " · " + speed + " km/h" : ""}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <button
          className="icon-btn small"
          aria-label={paused ? "Play updates" : "Pause updates"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <Time />
      </div>
    </div>
  );
}
function Header({ report }: { report: () => void }) {
  const path = usePathname();
  const [light, theme] = useState(false);
  const [language, toggleLanguage] = useState(false);
  const [mobile, menu] = useState(false);
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const click = (e: Event) => {
      if (!controls.current?.contains(e.target as Node)) {
        toggleLanguage(false);
        menu(false);
      }
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        toggleLanguage(false);
        menu(false);
      }
    };
    document.addEventListener("pointerdown", click);
    document.addEventListener("keydown", escape);
    requestAnimationFrame(() => theme(document.documentElement.dataset.theme === "light"));
    return () => {
      document.removeEventListener("pointerdown", click);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  function switchTheme() {
    const value = light ? "dark" : "light";
    document.documentElement.dataset.theme = value;
    theme(!light);
    try {
      localStorage.setItem("kp-theme", value);
    } catch {}
  }
  const links = nav.map(({ href, name, Icon }) => (
    <Link
      key={href}
      aria-current={href === path ? "page" : undefined}
      href={href}
      onClick={() => menu(false)}
    >
      <Icon size={17} />
      {name}
    </Link>
  ));
  return (
    <header>
      <div className="wrap header-inner">
        <Link href="/" className="brand" aria-label="Karachi Pulse overview">
          <Image unoptimized src="/icon.svg" alt="" width={46} height={44} />
          <span>
            Karachi<b>Pulse</b>
          </span>
        </Link>
        <nav aria-label="Primary" className="desktop-nav">
          {links}
        </nav>
        <div ref={controls} className="header-actions">
          <button
            className="icon-btn"
            onClick={switchTheme}
            aria-label={"Switch to " + (light ? "dark" : "light") + " mode"}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <div className="relative">
            <button
              aria-label="Language"
              className="language"
              aria-expanded={language}
              onClick={() => {
                toggleLanguage(!language);
                menu(false);
              }}
            >
              <Globe size={17} />
              <span>EN</span>
              <ChevronDown size={13} />
            </button>
            {language && (
              <div className="popover language-pop">
                <button onClick={() => toggleLanguage(false)}>
                  English <Check size={16} />
                </button>
                <div>
                  <span lang="ur" dir="rtl">
                    اردو
                  </span>{" "}
                  <small>Coming soon</small>
                </div>
              </div>
            )}
          </div>
          <button
            className="primary"
            onClick={() => {
              menu(false);
              toggleLanguage(false);
              report();
            }}
          >
            <Plus size={19} />
            <span>
              Report<span className="wide"> Issue</span>
            </span>
          </button>
          <button
            className="mobile-menu icon-btn"
            aria-label="Navigation menu"
            aria-expanded={mobile}
            onClick={() => {
              menu(!mobile);
              toggleLanguage(false);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          {mobile && (
            <nav className="mobile-nav popover" aria-label="Mobile">
              {links}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const [overlay, setOverlay] = useState<Overlay>();
  const [records, setRecords] = useState<Records>({ tickets: [], voted: [] });
  const [storageError, warn] = useState(false);
  const [started, start] = useState(0);
  const [traffic, read] = useState(() => simulatedTraffic(0));
  const pathname = usePathname();
  useEffect(() => {
    const now = Date.now();
    const refresh = () => {
      try {
        setRecords(readRecords(localStorage.getItem(key)));
        warn(false);
      } catch {
        warn(true);
      }
    };
    const frame = requestAnimationFrame(() => {
      refresh();
      start(now);
    });
    const sync = (e: StorageEvent) => {
      if (e.key === key || e.key === null) refresh();
    };
    window.addEventListener("storage", sync);
    const timer = setInterval(
      () => read(simulatedTraffic(Math.floor((Date.now() - now) / 15000))),
      15000,
    );
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function save(updated: Records) {
    setRecords(updated);
    try {
      localStorage.setItem(key, JSON.stringify(updated));
      warn(false);
    } catch {
      warn(true);
    }
  }
  const complaints = [...records.tickets, ...samples];
  function submit(data: Report) {
    const id = ticketId(complaints.map((c) => c.id));
    const ticket: Complaint = {
      ...data,
      id,
      created: new Date().toISOString(),
      status: "Submitted",
      votes: 0,
    };
    save({ ...records, tickets: [ticket, ...records.tickets] });
    return id;
  }
  function inspect(project: Project, segment?: number) {
    setOverlay({ kind: "project", project, segment });
  }
  const report = (location?: string) => setOverlay({ kind: "report", location });
  const showTicket = (id: string) => setOverlay({ kind: "ticket", id });
  const close = () => setOverlay(undefined);
  const ticket = overlay?.kind === "ticket" ? complaints.find((c) => c.id === overlay.id) : null;
  return (
    <MotionConfig reducedMotion="user">
      <CityContext.Provider
        value={{
          inspect,
          showTicket,
          report,
          submit,
          complaints,
          voted: records.voted,
          vote: (id) => save(toggleVote(records, id)),
          traffic,
          started,
          storageError,
        }}
      >
        <Header report={() => report()} />
        <Ticker open={inspect} speed={traffic[1].speed} />
        {storageError && (
          <div className="notice" role="alert">
            Browser storage unavailable or full. Your changes may only last until you reload.
          </div>
        )}
        <motion.main
          key={pathname}
          initial={{ y: 4 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.2 }}
          className="wrap"
        >
          {children}
        </motion.main>
        <footer className="wrap">
          <span>Karachi Pulse · Civic dashboard demo</span>
          <span>Simulated data and illustrative images · Reports stay in this browser</span>
        </footer>
        {overlay?.kind === "project" && (
          <Inspection project={overlay.project} initial={overlay.segment} close={close} />
        )}
        {overlay?.kind === "report" && <ReportForm location={overlay.location} close={close} />}
        {ticket && <Ticket ticket={ticket} close={close} />}
      </CityContext.Provider>
    </MotionConfig>
  );
}
