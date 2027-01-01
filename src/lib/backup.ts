import { z } from "zod";
import { dataSchema, type AppData } from "./schema";

const backupSchema = z.object({
  app: z.literal("invoice-builder"),
  version: z.literal(1),
  exportedAt: z.string(),
  data: dataSchema,
});

export function serializeBackup(data: AppData): string {
  const backup: z.infer<typeof backupSchema> = {
    app: "invoice-builder",
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  return JSON.stringify(backup, null, 2);
}

/** Throws an Error with a message fit for the user when the file is unusable. */
export function parseBackup(text: string): AppData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("That file is not a valid backup: it does not contain JSON.");
  }
  const result = backupSchema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue.path.length ? ` (problem at ${issue.path.join(".")})` : "";
    throw new Error(`That file is not an Invoice Builder backup${where}.`);
  }
  return result.data.data;
}
