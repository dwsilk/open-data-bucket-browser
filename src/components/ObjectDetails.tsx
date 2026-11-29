import { useEffect, useState } from 'react';
import { Button, Heading, IconButton, SegmentedControl } from '@primer/react';
import { DownloadIcon, LinkExternalIcon, XIcon } from '@primer/octicons-react';
import { formatBytes, formatDate } from '../modules/format';
import { isHtml, previewKind } from '../modules/preview/preview';
import { headObject, type ObjectHead } from '../modules/s3/list';
import { cliCopy, objectUrl, s3Uri } from '../modules/s3/urls';
import { listedObject, listedStore } from '../state/listed';
import { navigate } from '../state/route';
import { useStore } from '../state/useStore';
import { CopyButton } from './CopyButton';
import { FilePreview } from './FilePreview';
import { ImagePreview } from './ImagePreview';
import styles from './Panel.module.css';

interface Props {
  bucket: string;
  region: string;
  objectKey: string;
}

type View = 'preview' | 'details';

/**
 * The selected object: a preview of a text, JSON, Markdown or image file, and
 * the details of any file. The view chosen stays the same from one file to
 * the next.
 *
 * Size, type and date come from a HEAD request rather than the listing, so a
 * deep link to an object works before, or without, the folder around it
 * being listed. The image preview needs the size too, to decide whether to
 * load by itself.
 */
export function ObjectDetails({ bucket, region, objectKey }: Props) {
  const [view, setView] = useState<View>('preview');
  const [head, setHead] = useState<{ key: string; value: ObjectHead | null } | null>(null);
  const kind = previewKind(objectKey);
  const name = objectKey.slice(objectKey.lastIndexOf('/') + 1) || objectKey;
  const https = objectUrl(bucket, region, objectKey);

  useEffect(() => {
    const abort = new AbortController();
    void headObject(bucket, region, objectKey, abort.signal).then(value => {
      if (!abort.signal.aborted) setHead({ key: objectKey, value });
    });
    return () => abort.abort();
  }, [bucket, region, objectKey]);

  // `undefined` until the HEAD request for this file answers.
  const info = head?.key === objectKey ? head.value : undefined;
  // The listing's size and date, once its page with this file has loaded.
  // They are there at once, and in buckets whose CORS rules leave out HEAD
  // they are the only source.
  const listed = listedObject(useStore(listedStore), bucket, objectKey);
  const size = listed?.size ?? (info === undefined ? undefined : (info?.size ?? null));
  const lastModified =
    info?.lastModified ?? listed?.lastModified ?? (info === undefined ? undefined : null);

  return (
    <section className={styles.file} aria-labelledby="object-heading">
      <div className={styles.fileHeader}>
        <div className={styles.sectionHeader}>
          <Heading as="h2" id="object-heading" className={styles.heading}>
            {name}
          </Heading>
          <IconButton
            size="small"
            variant="invisible"
            icon={XIcon}
            aria-label="Close file"
            onClick={() => navigate({ object: null })}
          />
        </div>
        {kind != null && (
          <SegmentedControl
            aria-label="Show"
            size="small"
            onChange={selected => setView(selected === 0 ? 'preview' : 'details')}
          >
            <SegmentedControl.Button selected={view === 'preview'}>Preview</SegmentedControl.Button>
            <SegmentedControl.Button selected={view === 'details'}>Details</SegmentedControl.Button>
          </SegmentedControl>
        )}
      </div>

      <div className={styles.fileBody}>
        {kind === 'image' && view === 'preview' ? (
          <ImagePreview key={https} url={https} name={name} size={size} />
        ) : kind != null && kind !== 'image' && view === 'preview' ? (
          <FilePreview url={https} kind={kind} />
        ) : (
          <Details
            bucket={bucket}
            objectKey={objectKey}
            https={https}
            size={size}
            contentType={info === undefined ? undefined : (info?.contentType ?? null)}
            lastModified={lastModified}
          />
        )}
      </div>
    </section>
  );
}

/** Each fact is `undefined` while it is being found, `null` if it cannot be. */
interface DetailsProps {
  bucket: string;
  objectKey: string;
  https: string;
  size: number | null | undefined;
  contentType: string | null | undefined;
  lastModified: string | null | undefined;
}

/** Shows an unsettled fact as "…", and one that cannot be found as "Unknown". */
function fact<T>(value: T | null | undefined, show: (value: T) => string): string {
  return value === undefined ? '…' : value === null ? 'Unknown' : show(value);
}

function Details({ bucket, objectKey, https, size, contentType, lastModified }: DetailsProps) {
  const uri = s3Uri(bucket, objectKey);
  const cli = cliCopy(bucket, objectKey);

  return (
    <>
      <dl className={styles.fields}>
        <dt>Size</dt>
        <dd>{fact(size, formatBytes)}</dd>
        <dt>Type</dt>
        <dd>{fact(contentType, type => type)}</dd>
        <dt>Last modified</dt>
        <dd>{fact(lastModified, date => formatDate(date, true))}</dd>
        <dt>S3 URI</dt>
        <dd className={styles.copyable}>
          <code>{uri}</code>
          <CopyButton value={uri} label="Copy S3 URI" />
        </dd>
        <dt>HTTPS URL</dt>
        <dd className={styles.copyable}>
          <code>{https}</code>
          <CopyButton value={https} label="Copy HTTPS URL" />
        </dd>
        <dt>AWS CLI</dt>
        <dd className={styles.copyable}>
          <code>{cli}</code>
          <CopyButton value={cli} label="Copy CLI command" />
        </dd>
      </dl>

      <div className={styles.actions}>
        <Button as="a" href={https} leadingVisual={DownloadIcon}>
          Download
        </Button>
        {isHtml(objectKey) && (
          <Button
            as="a"
            href={https}
            target="_blank"
            rel="noreferrer"
            leadingVisual={LinkExternalIcon}
          >
            Open in new tab
          </Button>
        )}
      </div>
    </>
  );
}
