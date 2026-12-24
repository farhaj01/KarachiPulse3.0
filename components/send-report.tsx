"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  ClipboardCopy,
  Download,
  Mail,
  MessageCircle,
  Phone,
  Share2,
} from "lucide-react";
import { authorities, routeReport, type Authority } from "@/data/authorities";
import { complaintMessage, type Channel, type Complaint } from "@/data/complaints";
import { onCorridor } from "@/data/corridor";
import { useCity } from "./context";
import { datePKT, timePKT } from "./ui";

const mailto = (to: string[], { subject, body }: { subject: string; body: string }) =>
  "mailto:" +
  to.join(",") +
  "?subject=" +
  encodeURIComponent(subject) +
  "&body=" +
  encodeURIComponent(body.replace(/\n/g, "\r\n"));

/** Hands a saved report to the people responsible, through the reporter's own email or phone. */
export function SendReport({ ticket: t }: { ticket: Complaint }) {
  const { contacted } = useCity();
  const [note, say] = useState("");
  const to = routeReport(t.category, t.point);
  const byEmail = to.filter((a) => a.email);
  const onRoad = !!onCorridor(t.point);
  const done = (a: string, channel: Channel) =>
    t.contacts?.find((c) => c.authority === a && c.channel === channel);
  const log = (list: Authority[], channel: Channel) =>
    contacted(t.id, { authority: list.map((a) => a.short).join(" and "), channel });
  async function copy(a?: Authority) {
    const { subject, body } = complaintMessage(t, a?.name ?? to.map((x) => x.name).join(", "));
    try {
      await navigator.clipboard.writeText(subject + "\n\n" + body);
      say(a ? "Report copied. Paste it into the " + a.short + " form." : "Report copied.");
    } catch {
      say("Copying is blocked in this browser. Select the text below instead.");
    }
  }
  async function share() {
    const { subject, body } = complaintMessage(t, to.map((a) => a.name).join(", "));
    try {
      const files: File[] = [];
      if (t.photo) {
        const blob = await (await fetch(t.photo)).blob();
        files.push(new File([blob], t.id + ".jpg", { type: "image/jpeg" }));
      }
      const data: ShareData = { title: subject, text: body };
      if (files.length && navigator.canShare?.({ files })) data.files = files;
      await navigator.share(data);
      contacted(t.id, { authority: "Another app", channel: "Shared" });
    } catch {}
  }
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  const line = (a: Authority, i: number) => {
    const message = complaintMessage(t, a.name);
    const step = (channel: Channel) => (done(a.short, channel) ? <Check size={15} /> : null);
    return (
      <li key={a.id}>
        <div>
          <h4>{a.name}</h4>
          <small>
            {i === 0 ? "Responsible for this" : a.id === "mayor" ? "Copy in the Mayor" : "Also involved"}
          </small>
        </div>
        <p>{a.handles}</p>
        <div className="channels">
          {a.email && (
            <a className="control" href={mailto([a.email], message)} onClick={() => log([a], "Email")}>
              {step("Email") ?? <Mail size={15} />} Email
            </a>
          )}
          {a.whatsapp && (
            <a
              className="control"
              href={
                "https://wa.me/" +
                a.whatsapp +
                "?text=" +
                encodeURIComponent(message.subject + "\n\n" + message.body)
              }
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => log([a], "WhatsApp")}
            >
              {step("WhatsApp") ?? <MessageCircle size={15} />} WhatsApp
            </a>
          )}
          <a className="control" href={"tel:" + a.phone.dial} onClick={() => log([a], "Phone")}>
            {step("Phone") ?? <Phone size={15} />} Call {a.phone.label}
          </a>
          {a.form && (
            <a
              className="control"
              href={a.form}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                copy(a);
                log([a], "Official form");
              }}
            >
              {step("Official form") ?? <ArrowUpRight size={15} />} Official form
            </a>
          )}
        </div>
        {a.note && <small>{a.note}</small>}
      </li>
    );
  };
  return (
    <section className="send" aria-label="Send this report">
      <h3>Send it to the authorities</h3>
      <p>
        The message is ready with the place, time and a map link. It goes from your own email or phone,
        so check it and press send there.
      </p>
      {byEmail.length > 0 && (
        <a
          className="primary"
          href={mailto(
            byEmail.map((a) => a.email!),
            complaintMessage(t, byEmail.map((a) => a.name).join(", ")),
          )}
          onClick={() => log(byEmail, "Email")}
        >
          <Mail size={17} /> Email {byEmail.map((a) => a.short).join(" and ")}
        </a>
      )}
      <ol>{to.map(line)}</ol>
      <div className="channels">
        <button
          type="button"
          className="control"
          onClick={() => {
            copy();
            contacted(t.id, { authority: "Clipboard", channel: "Copied" });
          }}
        >
          <ClipboardCopy size={15} /> Copy report text
        </button>
        {canShare && (
          <button type="button" className="control" onClick={share}>
            <Share2 size={15} /> Share{t.photo ? " with photo" : ""}
          </button>
        )}
        {t.photo && (
          <a className="control" href={t.photo} download={t.id + ".jpg"}>
            <Download size={15} /> Save photo to attach
          </a>
        )}
      </div>
      <small aria-live="polite">{note}</small>
      <details>
        <summary>Read the message</summary>
        <pre>{complaintMessage(t, to.map((a) => a.name).join(", ")).body}</pre>
      </details>
      {onRoad && (
        <details>
          <summary>No answer from TransKarachi?</summary>
          <ol>{line(authorities.adb, 1)}</ol>
        </details>
      )}
      {!!t.contacts?.length && (
        <div className="history">
          <h4>Opened from this report</h4>
          <ul>
            {t.contacts.map((c) => (
              <li key={c.authority + c.channel}>
                {c.channel}: {c.authority}{" "}
                <small>
                  {datePKT(new Date(c.at))}, {timePKT(new Date(c.at))}
                </small>
              </li>
            ))}
          </ul>
          <small>Karachi Pulse cannot see whether the message was sent or answered.</small>
        </div>
      )}
    </section>
  );
}
