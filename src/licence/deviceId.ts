import { ZaimNative } from '../native/ZaimNative';

let cached = '';

/** This phone's Android ID, '' if it cannot be read. */
export async function getDeviceId(): Promise<string> {
  if (!cached) cached = await ZaimNative.getAndroidId().catch(() => '');
  return cached;
}
