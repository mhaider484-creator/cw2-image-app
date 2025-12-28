import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { randomUUID } from "crypto";
import { photosContainer, makeUploadSasUrl } from "../shared/clients";

type CreatePhotoBody = {
  title?: string;
  caption?: string;
  location?: string;
  peopleTags?: string[];
  fileName?: string;   // e.g. "cat.png"
  contentType?: string; // e.g. "image/png"
};

export async function photosCreate(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const body = (await request.json().catch(() => ({}))) as CreatePhotoBody;

  const title = (body.title || "").trim();
  const caption = (body.caption || "").trim();
  const location = (body.location || "").trim();
  const peopleTags = Array.isArray(body.peopleTags) ? body.peopleTags.map(String) : [];

  if (!title) {
    return { status: 400, jsonBody: { error: "title is required" } };
  }

  // Create a blob name that won't collide
  const id = randomUUID();
  const safeFile = (body.fileName || "upload").replace(/[^\w.\-]/g, "_");
  const blobName = `${id}-${safeFile}`;

  // Create a record in Cosmos (metadata only)
  const doc = {
    id,
    blobName,
    title,
    caption,
    location,
    peopleTags,
    createdAt: new Date().toISOString(),
  };

  await photosContainer.items.create(doc);

  // SAS URL for browser upload directly to Blob (private container stays private)
  const uploadUrl = makeUploadSasUrl(blobName, 10);

  return {
    status: 201,
    jsonBody: {
      id,
      uploadUrl,
      blobName,
      note: "Upload the file to uploadUrl using HTTP PUT.",
    },
  };
}

app.http("photosCreate", {
  route: "photos",
  methods: ["POST"],
  authLevel: "anonymous",
  handler: photosCreate,
});
