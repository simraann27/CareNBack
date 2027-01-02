// The preview UI works with either Supabase Realtime or the local review feed.
export const showBookingPreviews =
  import.meta.env.DEV &&
  ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
