export const cfg = {
  blobConn: process.env.BLOB_CONNECTION_STRING!,
  blobContainerPhotos: process.env.BLOB_CONTAINER_PHOTOS || "photos",

  cosmosConn: process.env.COSMOS_CONNECTION_STRING!,
  cosmosDb: process.env.COSMOS_DB_NAME || "imagedb",
  cosmosPhotos: process.env.COSMOS_CONTAINER_PHOTOS || "photos",
};

export function requireEnv() {
  const missing = Object.entries(cfg)
    .filter(([_, v]) => !v)
    .map(([k]) => k);
  if (missing.length) {
    throw new Error(`Missing env vars: ${missing.join(", ")}`);
  }
}
