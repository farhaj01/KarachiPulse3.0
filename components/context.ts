import { createContext, useContext } from "react";
import type { Project } from "@/data/projects";
import type { Complaint, Report } from "@/data/complaints";
import type { TrafficReading } from "@/data/feed";
export interface Portal {
  inspect: (project: Project, segment?: number) => void;
  showTicket: (id: string) => void;
  report: (location?: string) => void;
  submit: (report: Report) => string;
  complaints: Complaint[];
  voted: string[];
  vote: (id: string) => void;
  traffic: TrafficReading[];
  started: number;
  storageError: boolean;
}
export const CityContext = createContext<Portal | null>(null);
export function useCity() {
  return useContext(CityContext)!;
}
