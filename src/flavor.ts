import type { ComponentType } from 'react';

/**
 * USER version (the one in the source). scripts/build-apks.sh swaps in the DEV version only while it builds the
 * DEV APK, so the code generator is never inside the user APK.
 */
export const IS_DEV_APP: boolean = false;
export const DeveloperScreen: ComponentType | null = null;
export const checkDevPassword: ((password: string) => Promise<string | null>) | null = null;
