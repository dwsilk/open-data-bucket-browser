import { describe, expect, it } from 'vitest';
import type { S3Object } from '../modules/s3/list';
import { listedObject } from './listed';

const file = (key: string): S3Object => ({
  key,
  size: 10,
  lastModified: '2024-01-02T00:00:00.000Z',
  etag: '"x"',
  storageClass: 'STANDARD',
});

describe('listedObject', () => {
  const listed = { bucket: 'b', objects: [file('a.png'), file('b.png')] };

  it('finds a listed file by bucket and key', () => {
    expect(listedObject(listed, 'b', 'b.png')?.key).toBe('b.png');
  });

  it('finds nothing for another bucket or a file not loaded yet', () => {
    expect(listedObject(listed, 'other', 'a.png')).toBeUndefined();
    expect(listedObject(listed, 'b', 'c.png')).toBeUndefined();
  });
});
