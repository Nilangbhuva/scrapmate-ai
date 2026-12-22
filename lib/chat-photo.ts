export type PhotoConfidence = "low" | "medium" | "high";
export type PhotoMatchDisposition = "uncertain" | "confirm" | "identified";

export function photoMatchDisposition(materialName: string, confidence: PhotoConfidence): PhotoMatchDisposition {
  if (!materialName.trim() || confidence === "low") return "uncertain";
  return confidence === "high" ? "identified" : "confirm";
}
