import { SiteHeader } from "@/app/components/site-header";
import { MaterialCatalogue } from "@/app/components/material-catalogue";

export const metadata = { title: "Materials — ScrapMate AI" };

export default function MaterialsPage() {
  return <main className="app-shell"><SiteHeader active="materials" /><MaterialCatalogue /></main>;
}
