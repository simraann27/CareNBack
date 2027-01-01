import { supabase } from '@/lib/supabase';
import type { Business } from './BusinessFields';
export type Details = Record<string, Record<string, string>>;
export type Category = { id: string; name: string; slug: string; is_active: boolean };
export type Profile = Business & {
  id: string;
  categories: Category[];
  published: boolean;
  verification_expires_at: string | null;
};
export type Booking = {
  id: string;
  booking_type: string;
  status: string;
  scheduled_start: string | null;
  scheduled_end: string | null;
  timezone: string;
  address: string | null;
  updated_at: string;
  vendor_progress?: string | null;
  next_step?: string | null;
  decision: string | null;
  note: string | null;
};
export type Offering = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  availability: string;
  currency: string;
  fee_cents: number | null;
};
export type Credential = {
  id: string;
  file_name: string;
  storage_path: string;
  verification_status: string;
  document_type: string;
  expires_at: string | null;
  created_at: string;
};
export type Conversation = {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  last_message_at: string;
};
export type Message = { id: string; body: string; sender_type: string; created_at: string };
export type Notice = {
  id: string;
  subject: string;
  body: string;
  read_at: string | null;
  created_at: string;
};
export type Summary = {
  unread: number;
  bookings: number;
  pending: number;
  documents: number;
  services: number;
  messages: number;
  thread?: Conversation;
};
export type Section =
  'overview' | 'profile' | 'services' | 'bookings' | 'documents' | 'messages' | 'notifications';
export type Page = {
  profile: Profile;
  summary: Summary;
  items: Booking[] | Offering[] | Notice[] | Credential[] | Conversation[] | Message[] | Profile;
};
export async function action(name: string, args: Record<string, unknown>) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    if (error.code === '23505') throw new Error('A record with these details already exists.');
    if (error.code === 'P0001') throw new Error(error.message);
    throw new Error('Unable to complete the request. Refresh the page and try again.');
  }
  return data;
}
export async function view(
  section: Section | 'assignments',
  page = 0,
  ticket?: string,
  signal?: AbortSignal,
): Promise<Page | null> {
  const query = supabase.rpc('vendor_view', {
    _section: section,
    _page: page,
    _ticket: ticket ?? null,
  });
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error || !data)
    throw new Error('This page is unavailable. Check your vendor access and try again.');
  return data.setup ? null : data;
}
export async function saveProfile(form: FormData, upload?: { path: string; filename: string }) {
  const details: Details = {};
  for (const [key, value] of form.entries()) {
    if (!key.startsWith('detail:')) continue;
    const [, id, label] = key.split(':');
    (details[id] ??= {})[label] = String(value).trim();
  }
  await action('vendor_profile', {
    _business: form.get('business'),
    _phone: form.get('phone'),
    _city: form.get('city'),
    _email: form.get('email'),
    _website: form.get('website'),
    _details: details,
    _categories: upload ? form.getAll('category') : null,
    _path: upload?.path ?? null,
    _filename: upload?.filename ?? null,
  });
}
export async function credentialUrl(path: string) {
  const { data, error } = await supabase.storage
    .from('provider-documents')
    .createSignedUrl(path, 60);
  if (error || !data) throw new Error('Unable to open this document.');
  return data.signedUrl;
}
export async function submitFile(owner: string, form: FormData, registration = false) {
  const file = form.get('file');
  const extensions: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
  };
  if (
    !(file instanceof File) ||
    !extensions[file.type] ||
    !file.size ||
    file.size > 10485760 ||
    file.name.length > 255
  )
    throw new Error('Choose a PDF, JPEG or PNG up to 10 MB with a shorter file name.');
  if (registration && !form.get('category')) throw new Error('Choose a service category.');
  const path = owner + '/' + crypto.randomUUID() + '.' + extensions[file.type];
  const bucket = supabase.storage.from('provider-documents');
  const { error } = await bucket.upload(path, file, { upsert: false });
  if (error) throw new Error('Upload failed. Check your connection and try again.');
  try {
    if (registration) await saveProfile(form, { path, filename: file.name });
    else
      await action('vendor_credential', {
        _path: path,
        _filename: file.name,
        _kind: form.get('kind'),
        _expiry: form.get('expiry') || null,
      });
  } catch (e) {
    const cleanup = await bucket.remove([path]);
    if (cleanup.error)
      throw new Error('Upload could not be confirmed. Contact the agency before retrying.');
    throw e;
  }
}
