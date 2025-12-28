import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { photosContainer, makeReadSasUrl } from "../shared/clients";

export async function photosList(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const query = request.query.get("q")?.trim().toLowerCase() || "";

  // Simple feed: list newest first (for coursework)
  // NOTE: Cosmos needs an ORDER BY on indexed fields. createdAt is fine as string ISO.
  const sql = query
    ? {
        query:
          "SELECT TOP 50 * FROM c WHERE CONTAINS(LOWER(c.title), @q) OR CONTAINS(LOWER(c.caption), @q) ORDER BY c.createdAt DESC",
        parameters: [{ name: "@q", value: query }],
      }
    : {
        query: "SELECT TOP 50 * FROM c ORDER BY c.createdAt DESC",
      };

  const { resources } = await photosContainer.items.query(sql as any).fetchAll();

  const items = (resources || []).map((p: any) => ({
    id: p.id,
    title: p.title,
    caption: p.caption,
    location: p.location,
    peopleTags: p.peopleTags || [],
    createdAt: p.createdAt,
    imageUrl: makeReadSasUrl(p.blobName, 10),
  }));

  return { status: 200, jsonBody: { items } };
}

app.http("photosList", {
  route: "photos",
  methods: ["GET"],
  authLevel: "anonymous",
  handler: photosList,
});
