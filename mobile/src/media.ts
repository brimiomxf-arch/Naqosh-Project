import { File, Paths } from 'expo-file-system';

export async function persistLocalMedia(uri: string, prefix: string, defaultExtension: string) {
  const extension = uri.split(/[?#]/)[0].split('.').pop()?.toLowerCase();
  const safeExtension = extension && /^[a-z0-9]{2,5}$/.test(extension) ? extension : defaultExtension;
  const destination = new File(Paths.document, `${prefix}-${Date.now()}.${safeExtension}`);
  await new File(uri).copy(destination, { overwrite: true });
  return destination.uri;
}
