import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { scanImagesTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { createHash } from "crypto";

const router: IRouter = Router();

/* ─── POST /api/scan-images — upload evidence photo with EXIF + hash ────── */
router.post("/scan-images", async (req, res) => {
  const {
    userId, vehicleId, rokneId,
    imageData, mimeType = "image/jpeg",
    exifData, lat, lon, accuracy, capturedAt,
    sha256Hash,
  } = req.body as {
    userId?: string; vehicleId?: string; rokneId?: string;
    imageData: string; mimeType?: string;
    exifData?: Record<string, unknown>;
    lat?: number; lon?: number; accuracy?: number;
    capturedAt?: string;
    sha256Hash?: string;
  };

  if (!imageData?.startsWith("data:")) {
    res.status(400).json({ error: "imageData must be a base64 data URI" });
    return;
  }

  const base64 = imageData.replace(/^data:[^;]+;base64,/, "");
  const approxBytes = Math.ceil(base64.length * 0.75);
  if (approxBytes > 4 * 1024 * 1024) {
    res.status(413).json({ error: "Image exceeds 4MB limit" });
    return;
  }

  /* Server-side SHA-256 verification / generation */
  const serverHash = createHash("sha256").update(base64).digest("hex");
  /* If client sent a hash, verify it matches */
  if (sha256Hash && sha256Hash !== serverHash) {
    res.status(400).json({ error: "hash_mismatch", message: "Client hash does not match server-computed hash. Upload rejected." });
    return;
  }

  const [img] = await db.insert(scanImagesTable).values({
    userId: userId ?? null,
    vehicleId: vehicleId ?? null,
    rokneId: rokneId ?? null,
    imageData: base64,
    mimeType,
    exifData: exifData ?? null,
    lat: lat?.toString() ?? null,
    lon: lon?.toString() ?? null,
    accuracy: accuracy?.toString() ?? null,
    sha256Hash: serverHash,
    capturedAt: capturedAt ? new Date(capturedAt) : new Date(),
  }).returning();

  res.json({ id: img!.id, sha256Hash: serverHash, capturedAt: img!.capturedAt.toISOString() });
});

/* ─── GET /api/admin/scan-images/:userId — list images for case ─────────── */
router.get("/admin/scan-images/:userId", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "unauthenticated" }); return; }

  const { userId } = req.params;
  const images = await db
    .select({
      id: scanImagesTable.id,
      vehicleId: scanImagesTable.vehicleId,
      rokneId: scanImagesTable.rokneId,
      mimeType: scanImagesTable.mimeType,
      exifData: scanImagesTable.exifData,
      lat: scanImagesTable.lat,
      lon: scanImagesTable.lon,
      accuracy: scanImagesTable.accuracy,
      sha256Hash: scanImagesTable.sha256Hash,
      capturedAt: scanImagesTable.capturedAt,
    })
    .from(scanImagesTable)
    .where(eq(scanImagesTable.userId, userId))
    .orderBy(desc(scanImagesTable.capturedAt))
    .limit(50);

  res.json(images.map(i => ({ ...i, capturedAt: i.capturedAt.toISOString() })));
});

/* ─── GET /api/admin/scan-images/:userId/:imageId — full image + hash ───── */
router.get("/admin/scan-images/:userId/:imageId", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "unauthenticated" }); return; }

  const { imageId } = req.params;
  const [img] = await db.select().from(scanImagesTable).where(eq(scanImagesTable.id, imageId));
  if (!img) { res.status(404).json({ error: "not_found" }); return; }

  /* Re-verify hash on read for tamper detection */
  const { createHash: ch } = await import("crypto");
  const verifiedHash = ch("sha256").update(img.imageData).digest("hex");
  const hashIntact = verifiedHash === img.sha256Hash;

  res.json({
    id: img.id,
    dataUri: `data:${img.mimeType};base64,${img.imageData}`,
    exifData: img.exifData,
    lat: img.lat,
    lon: img.lon,
    accuracy: img.accuracy,
    sha256Hash: img.sha256Hash,
    hashIntact,
    capturedAt: img.capturedAt.toISOString(),
  });
});

export default router;
