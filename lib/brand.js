// ---- Brand settings --------------------------------------------------------
// Change these on a rebrand. Everything in the hub reads from here.
export const GREEN = "#93BF20";
export const BLACK = "#0B0B0B";
export const WHITE = "#FFFFFF";

export const DIVISIONS = [
  "Senior Finance",
  "Transactional Finance",
  "Business Support",
  "Construction",
  "Engineering",
  "Health, Safety & Environment",
  "Industrial",
  "Manufacturing",
  "Marketing",
  "People & Culture",
  "Procurement & Supply Chain",
  "Sales",
  "Skilled Shop Floor",
  "Technology & Transformation",
  "Leadership & Executive",
];

export const CONTRACT_TYPES = ["Contract", "FTC", "Temporary", "Temp to Perm", "Part-time"];

// "LEADERSHIP & EXECUTIVE" -> "leadership-executive" (the photo folder name)
export function slug(s) {
  return String(s || "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
