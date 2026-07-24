export type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export function getNotificationPermission(): PermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission as PermissionState;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  const result = await Notification.requestPermission();
  return result as PermissionState;
}
