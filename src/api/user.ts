import { API_BASE_URL, apiRequest } from '../config/api';

export type UserProfile = {
  _id: string;
  phone: string;
  name: string;
  email?: string;
  dateOfBirth?: string | null;
  gender?: string;
  profilePhotoUrl?: string;
  wallet?: number;
  referralCode?: string;
};

export type UpdateUserProfileBody = {
  name?: string;
  email?: string;
  dateOfBirth?: string | null;
  gender?: string;
};

export type UserAddress = {
  _id: string;
  label: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  lat: number | null;
  lng: number | null;
  isDefault?: boolean;
};

export async function fetchUserAddresses(token: string) {
  return apiRequest<{ addresses: UserAddress[] }>('/user/address', { token });
}

export async function addUserAddress(
  token: string,
  body: {
    label?: string;
    line1: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    setAsDefault?: boolean;
  }
) {
  return apiRequest<{ addresses: UserAddress[] }>('/user/address', {
    method: 'POST',
    body,
    token,
  });
}

export async function selectUserAddress(token: string, addressId: string) {
  return apiRequest<{ addresses: UserAddress[] }>('/user/address/select', {
    method: 'PATCH',
    body: { addressId },
    token,
  });
}

export async function deleteUserAddress(token: string, addressId: string) {
  return apiRequest<{ addresses: UserAddress[] }>(`/user/address/${encodeURIComponent(addressId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function registerExpoPushToken(sessionToken: string, token: string) {
  return apiRequest<{ message: string }>('/user/push-token', {
    method: 'POST',
    body: { token },
    token: sessionToken,
  });
}

export function formatAddressOneLine(a: UserAddress): string {
  const parts = [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', '), a.pincode].filter(
    (x) => x && String(x).trim()
  );
  return parts.join(', ');
}

export async function updateUserProfile(token: string, body: UpdateUserProfileBody) {
  return apiRequest<{ message: string; user: UserProfile }>('/user/update', {
    method: 'PUT',
    token,
    body,
  });
}

/** Multipart upload; field name must be `file`. */
export async function uploadUserProfilePhoto(
  token: string,
  file: { uri: string; name?: string; type?: string }
) {
  const form = new FormData();
  const name = file.name || 'profile.jpg';
  const type = file.type || 'image/jpeg';
  form.append('file', { uri: file.uri, name, type } as unknown as Blob);

  const url = `${API_BASE_URL}/user/profile/photo`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60_000);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const data = (await response.json().catch(() => ({}))) as { message?: string; user?: UserProfile };
  if (!response.ok) {
    throw new Error(data.message || `Upload failed (${response.status})`);
  }
  return data as { message: string; user: UserProfile; url: string };
}
