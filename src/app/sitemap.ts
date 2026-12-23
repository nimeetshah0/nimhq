import type { MetadataRoute } from "next";
import { getBuildTimestamp } from "@/lib/build-info";
import { getAllNotes } from "@/lib/notes";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = await getBuildTimestamp();
  const notes = getAllNotes();

  return [
    {
      url: site.url,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${site.url}/notes`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...notes.map((note) => ({
      url: `${site.url}/notes/${note.slug}`,
      lastModified: note.date ? new Date(note.date) : lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
