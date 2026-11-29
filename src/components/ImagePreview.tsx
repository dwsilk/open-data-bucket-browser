import { useState } from 'react';
import { Button, Spinner } from '@primer/react';
import { ImageIcon } from '@primer/octicons-react';
import { formatBytes } from '../modules/format';
import { imageLoadsAtOnce } from '../modules/preview/preview';
import styles from './ImagePreview.module.css';

interface Props {
  url: string;
  name: string;
  /** `undefined` while the size is being found, `null` if it cannot be. */
  size: number | null | undefined;
}

/**
 * The image, scaled to the panel, linking to the full-size file. It is always
 * an `<img>`, never inline markup: an SVG in an `<img>` cannot run script or
 * load anything else. The browser needs no CORS to show it, so this works
 * even where the text previews cannot read the file.
 *
 * Rendered with a `key` per file, so its state starts afresh for each one.
 */
export function ImagePreview({ url, name, size }: Props) {
  const [requested, setRequested] = useState(false);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  if (size === undefined) {
    return (
      <p className={styles.note}>
        <Spinner size="small" /> Checking the image size…
      </p>
    );
  }

  if (!requested && !imageLoadsAtOnce(size)) {
    return (
      <div>
        <Button leadingVisual={ImageIcon} onClick={() => setRequested(true)}>
          Load preview ({size == null ? 'Unknown' : formatBytes(size)})
        </Button>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <p className={styles.note}>
        This image can’t be shown here. The file may be damaged, or not the image its name suggests.
        Download it to view it.
      </p>
    );
  }

  return (
    <>
      {status === 'loading' && (
        <p className={styles.note}>
          <Spinner size="small" /> Loading image…
        </p>
      )}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className={status === 'loaded' ? styles.frame : styles.hidden}
        title="Open the full-size image in a new tab"
      >
        <img
          src={url}
          alt={name}
          decoding="async"
          className={styles.image}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
        />
      </a>
    </>
  );
}
