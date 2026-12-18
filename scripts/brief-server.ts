import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const briefSchema = z.object({
  submissionId: z.uuid().optional(),
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  company: z.string().trim().max(150).default(""),
  message: z.string().trim().min(20).max(5000),
  tasks: z.array(z.enum(["Brand identity", "Website", "3D / WebGL", "Motion", "Something else"])).min(1).max(5),
  budget: z.enum(["€5–10k", "€10–25k", "€25–50k", "€50k+", "Let’s discuss"]),
  website: z.string().max(0).default(""),
  consent: z.literal(true),
}).strict();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let sameOrigin = false;
    try {
      const source = new URL(origin);
      sameOrigin = source.host === request.headers.get("host") && source.protocol === new URL(request.url).protocol;
    } catch { sameOrigin = false; }
    if (!sameOrigin) return NextResponse.json({ error: "This form must be submitted from the studio website." }, { status: 403 });
  }
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ error: "Expected a JSON request." }, { status: 415 });
  }
  let payload: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("Missing body");
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 32768) {
        await reader.cancel();
        return NextResponse.json({ error: "Your brief is too long. Please keep it under 5,000 characters." }, { status: 413 });
      }
      chunks.push(value);
    }
    payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return NextResponse.json({ error: "The request could not be read. Please try again." }, { status: 400 });
  }
  const parsed = briefSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Check your name, email, project description, discipline, budget and consent." }, { status: 422 });
  }
  const { submissionId, ...details } = parsed.data;
  details.tasks = [...new Set(details.tasks)].sort();
  const fingerprint = createHash("sha256").update(JSON.stringify(details)).digest("hex");
  const id = submissionId ?? randomUUID();
  const reference = `KX-${id.slice(0, 8).toUpperCase()}`;
  const storage = path.resolve(process.env.BRIEF_STORAGE_DIR || path.join(process.cwd(), ".data", "briefs"));
  const filename = path.join(storage, `${id}.json`);
  const temporary = path.join(storage, `${id}-${randomUUID()}.tmp`);
  try {
    await mkdir(storage, { recursive: true, mode: 0o700 });
    await writeFile(temporary, JSON.stringify({ id, reference, fingerprint, createdAt: new Date().toISOString(), ...details }, null, 2), { flag: "wx", mode: 0o600 });
    try {
      await link(temporary, filename);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const existing = JSON.parse(await readFile(filename, "utf8"));
      if (existing.fingerprint !== fingerprint) return NextResponse.json({ error: "This submission changed. Please send it as a new brief." }, { status: 409 });
      return NextResponse.json({ reference: existing.reference }, { status: 200, headers: { "Cache-Control": "no-store" } });
    }
  } catch (error) {
    console.error("Brief storage failed:", error instanceof Error ? error.message : "Unknown storage error");
    return NextResponse.json({ error: "Storage is temporarily unavailable. Your brief has not been saved; please try again later." }, { status: 503 });
  } finally {
    await unlink(temporary).catch(() => {});
  }
  return NextResponse.json({ reference }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
