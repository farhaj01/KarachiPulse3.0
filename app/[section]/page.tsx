import { notFound } from "next/navigation";
import { Projects, Leadership, Traffic } from "@/components/sections";
import { Complaints } from "@/components/complaints";
import { UniversityRoad } from "@/components/university-road";
const pages = [
  { section: "university-road", title: "University Road works", View: UniversityRoad },
  { section: "projects", title: "Projects", View: Projects },
  { section: "traffic", title: "Traffic & News", View: Traffic },
  { section: "leadership", title: "Leadership & Initiatives", View: Leadership },
  { section: "complaints", title: "Complaints", View: Complaints },
];
type Props = { params: Promise<{ section: string }> };
export function generateStaticParams() {
  return pages.map(({ section }) => ({ section }));
}
export async function generateMetadata({ params }: Props) {
  const { section } = await params;
  return { title: pages.find((p) => p.section === section)?.title };
}
export default async function Section({ params }: Props) {
  const { section } = await params;
  const record = pages.find((p) => p.section === section);
  if (!record) notFound();
  return <record.View />;
}
