import { CosmosClient } from "@azure/cosmos";
import {
  BlobServiceClient,
  StorageSharedKeyCredential,
  generateBlobSASQueryParameters,
  BlobSASPermissions,
} from "@azure/storage-blob";
import { cfg, requireEnv } from "./config";

requireEnv();

export const cosmos = new CosmosClient(cfg.cosmosConn);
export const photosContainer = cosmos
  .database(cfg.cosmosDb)
  .container(cfg.cosmosPhotos);

export const blobService = BlobServiceClient.fromConnectionString(cfg.blobConn);
export const photosBlobContainer = blobService.getContainerClient(cfg.blobContainerPhotos);

// ---- SAS helpers ----
// We need account name + key for SAS signing. We can parse them from the connection string.
function parseStorageConnString(conn: string): { accountName: string; accountKey: string } {
  const parts = conn.split(";").reduce<Record<string, string>>((acc, kv) => {
    const [k, v] = kv.split("=", 2);
    if (k && v) acc[k] = v;
    return acc;
  }, {});
  const accountName = parts["AccountName"];
  const accountKey = parts["AccountKey"];
  if (!accountName || !accountKey) {
    throw new Error("Could not parse AccountName/AccountKey from BLOB_CONNECTION_STRING");
  }
  return { accountName, accountKey };
}

const { accountName, accountKey } = parseStorageConnString(cfg.blobConn);
const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey);

export function makeUploadSasUrl(blobName: string, minutes = 10): string {
  const startsOn = new Date(Date.now() - 5 * 60 * 1000); // 5 mins ago (clock skew safe)
  const expiresOn = new Date(Date.now() + minutes * 60 * 1000);

  const sas = generateBlobSASQueryParameters(
    {
      containerName: cfg.blobContainerPhotos,
      blobName,
      permissions: BlobSASPermissions.parse("cw"),
      startsOn,
      expiresOn,
    },
    sharedKeyCredential
  ).toString();

  const blobClient = photosBlobContainer.getBlobClient(blobName);
  return `${blobClient.url}?${sas}`;
}


export function makeReadSasUrl(blobName: string, minutes = 10): string {
  const startsOn = new Date(Date.now() - 5 * 60 * 1000);
  const expiresOn = new Date(Date.now() + minutes * 60 * 1000);

  const sas = generateBlobSASQueryParameters(
    {
      containerName: cfg.blobContainerPhotos,
      blobName,
      permissions: BlobSASPermissions.parse("r"),
      startsOn,
      expiresOn,
    },
    sharedKeyCredential
  ).toString();

  const blobClient = photosBlobContainer.getBlobClient(blobName);
  return `${blobClient.url}?${sas}`;
}
