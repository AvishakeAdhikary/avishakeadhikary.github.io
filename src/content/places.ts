import { projects } from "./knowledge";
import { profile } from "./profile";
import type { Project } from "./types";

type Point = { id: string; label: string; location: [number, number] };

/** Real places connected to the work: production clouds + where the research is published. */
export const GLOBE_HOME = { id: "kolkata", label: "Kolkata, India", location: [profile.location.lat, profile.location.lng] as [number, number] };

/** Coordinates of the cloud regions the knowledge base names (drawing data, not facts). */
const REGIONS: Record<string, [number, number]> = {
  Paris: [48.8566, 2.3522],
  Warsaw: [52.2297, 21.0122],
};

/**
 * One point per region a published project runs in. The knowledge base decides when a
 * project (and so where it runs) is public; a region without coordinates fails the build.
 */
export function deploymentPoints(list: Pick<Project, "slug" | "title" | "deployments">[]): Point[] {
  return list.flatMap((p) =>
    (p.deployments ?? []).map((d) => {
      const location = REGIONS[d.region];
      if (!location) throw new Error(`places: no coordinates for region "${d.region}" (project ${p.slug}); add it to REGIONS`);
      return { id: `${p.slug}-${d.region.toLowerCase()}`, label: `${d.region}: ${d.provider} cloud running ${p.title}`, location };
    }),
  );
}

export const GLOBE_POINTS: Point[] = [
  ...deploymentPoints(projects),
  { id: "springer", label: "Cham, Switzerland: Springer", location: [47.1758, 8.4622] },
  { id: "wiley", label: "Hoboken, USA: John Wiley & Sons", location: [40.744, -74.0324] },
  { id: "tandf", label: "Abingdon, UK: Taylor & Francis", location: [51.6708, -1.2879] },
];
