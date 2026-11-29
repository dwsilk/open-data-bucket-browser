/**
 * The files of the folder the bucket browser lists, so the file panel can
 * show a selected file's size and date from the listing.
 *
 * A HEAD request gives the same facts, but some buckets leave HEAD out of
 * their CORS rules, and the browser then hides the answer. The listing is a
 * GET, which those buckets allow. It holds the listing's own array, not a
 * copy.
 */
import type { S3Object } from '../modules/s3/list';
import { createStore } from './store';

export interface Listed {
  bucket: string;
  objects: readonly S3Object[];
}

export const EMPTY_LISTED: Listed = { bucket: '', objects: [] };

export const listedStore = createStore<Listed>(EMPTY_LISTED);

/** The listed file with this key in this bucket, if the listing has loaded it. */
export function listedObject(listed: Listed, bucket: string, key: string): S3Object | undefined {
  return listed.bucket === bucket ? listed.objects.find(o => o.key === key) : undefined;
}
