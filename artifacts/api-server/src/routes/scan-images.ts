import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { scanImagesTable, usersTable, vehiclesTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

/* ─── POST /api/scan-images — upload evidence photo with EXIF ────────────── */
router.post("/scan-images", async (req, res) => {
  const {
    userId, vehicleId, rokneId,
    imageData, mimeType = "image/jpeg",
    exifData, lat, lon, accuracy, capturedAt,
  } = req.body as {
    userId?: string; vehicleId?: string; rokneId?: string;
    imageData: string; mimeType?: string;
    exifData?: Record<string, unknown>;
    lat?: number; lon?: number; accuracy?: number;
    capturedAt?: string;
  };

  if (!imageData?.startsWith("data:")) {
    res.status(400).json({ error: "imageData must be a base64 data URI" });
    return;
  }

  /* Strip data URI prefix for storage — keep mime for reconstruction */
  const base64 = imageData.replace(/^data:[^;]+;base64,/, "");
  const approxBytes = Math.ceil(base64.length * 0.75);
  if (approxBytes > 4 * 1024 * 1024) {
    res.status(413).json({ error: "Image exceeds 4MB limit" });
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
    capturedAt: capturedAt ? new Date(capturedAt) : new Date(),
  }).returning();

  res.json({ id: img!.id, capturedAt: img!.capturedAt.toISOString() });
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
      capturedAt: scanImagesTable.capturedAt,
    })
    .from(scanImagesTable)
    .where(eq(scanImagesTable.userId, userId))
    .orderBy(desc(scanImagesTable.capturedAt))
    .limit(50);

  res.json(images.map(i => ({
    ...i,
    capturedAt: i.capturedAt.toISOString(),
  })));
});

/* ─── GET /api/admin/scan-images/:userId/:imageId — full image with data ── */
router.get("/admin/scan-images/:userId/:imageId", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "unauthenticated" }); return; }

  const { imageId } = req.params;
  const [img] = await db
    .select()
    .from(scanImagesTable)
    .where(eq(scanImagesTable.id, imageId));

  if (!img) { res.status(404).json({ error: "not_found" }); return; }

  const dataUri = `data:${img.mimeType};base64,${img.imageData}`;
  res.json({
    id: img.id,
    dataUri,
    exifData: img.exifData,
    lat: img.lat,
    lon: img.lon,
    accuracy: img.accuracy,
    capturedAt: img.capturedAt.toISOString(),
  });
});

export default router;
