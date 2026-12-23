import { ALPHABET, bitsOf, DAY, EPOCH, formatDeviceCode, isFullDeviceId, seal, UNLIMITED, VERSION } from '../licence/deviceCode';

/** DEV APK ONLY. A code for one phone. lastDay: works until 11:59 pm that day; null = no end. */
export function makeDeviceCode(deviceId: string, lastDay: Date | null): string {
  if (!isFullDeviceId(deviceId)) throw new Error('A Device ID has 16 characters. Check that nothing is missing.');
  let day = UNLIMITED;
  if (lastDay) {
    day = Math.round((Date.UTC(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate()) - EPOCH) / DAY);
    if (day < 0 || day >= UNLIMITED) throw new Error('Choose another end date.');
  }
  const payload = [...bitsOf(VERSION, 4), ...bitsOf(day, 16)];
  const bits = [...payload, ...seal(deviceId, payload)];
  let code = '';
  for (let i = 0; i < bits.length; i += 5) code += ALPHABET[parseInt(bits.slice(i, i + 5).join(''), 2)];
  return formatDeviceCode(code);
}
