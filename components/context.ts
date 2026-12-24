"use client";
import { createContext, useContext } from "react";
import type { Point, Project } from "@/data/projects";
import type { Complaint, Contact, IssueType, Report } from "@/data/complaints";
import type { TrafficReading } from "@/data/feed";
import type { NewsFeed } from "@/lib/news";

export type NewsState = {
  feed?: NewsFeed;
  /** `saved` means the last request failed and these headlines are from an earlier visit. */
  status: "loading" | "live" | "saved" | "failed";
  refreshing: boolean;
};
export type ReportStart = { location?: string; point?: Point; category?: IssueType };
type City = {
  inspect: (project: Project, segment?: number) => void;
  showWork: (id: string) => void;
  showTicket: (id: string) => void;
  report: (start?: ReportStart) => void;
  submit: (data: Report) => string;
  contacted: (id: string, contact: Omit<Contact, "at">) => void;
  resolve: (id: string, fixed: boolean) => void;
  complaints: Complaint[];
  voted: string[];
  vote: (id: string) => void;
  traffic: TrafficReading[];
  started: number;
  storageError: boolean;
  news: NewsState;
  refreshNews: () => void;
};
export const CityContext = createContext<City | null>(null);
export function useCity() {
  const context = useContext(CityContext);
  if (!context) throw Error("City context unavailable");
  return context;
}
