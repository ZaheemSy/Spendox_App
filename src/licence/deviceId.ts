import { SpendoxNative } from '../native/SpendoxNative';

let cached = '';

/** This phone's Android ID, '' if it cannot be read. */
export async function getDeviceId(): Promise<string> {
  if (!cached) cached = await SpendoxNative.getAndroidId().catch(() => '');
  return cached;
}
