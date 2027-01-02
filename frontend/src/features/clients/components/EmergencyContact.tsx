import { useState, type FormEvent } from 'react';
import { Phone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useClientPortal } from '../context/ClientPortalContext';
import { saveEmergencyContact } from '../api/clientPortal';

export function EmergencyContact({ userId }: { userId: string }) {
  const { clientDetails, setClientDetails } = useClientPortal();
  const phone = clientDetails?.emergency_contact_phone;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const raw = String(new FormData(event.currentTarget).get('emergencyPhone') ?? '').trim();
    const number = raw.replace(/[ ().-]/g, '');
    if (raw && !/^\+?[0-9]{7,15}$/.test(number)) {
      setError('Enter 7 to 15 digits, with an optional + at the start.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (number || phone) {
        const updated = await saveEmergencyContact(userId, !!clientDetails, number || null);
        setClientDetails(updated);
      }
      setNotice(number ? 'Emergency contact saved.' : 'No emergency number saved.');
      setEditing(false);
    } catch (err) {
      const missingField = typeof err === 'object' && err && 'code' in err &&
        (err.code === 'PGRST204' || err.code === '42703');
      setError(missingField ? 'Emergency contact storage is unavailable. Please contact support.'
        : 'Unable to save your emergency contact. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="emergency-heading" className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="emergency-heading" className="font-serif text-2xl font-medium">Emergency contact</h2>
        {!editing && <Button variant="secondary" size="sm" onClick={() => {
          setEditing(true);
          setNotice('');
          setError('');
        }}>{phone ? 'Edit number' : 'Add number'}</Button>}
      </div>
      <p className="mt-2 text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
        Add the number of someone we can contact in an emergency. Include their country code for international calls.
      </p>
      {editing ? (
        <form className="mt-5 space-y-4" onSubmit={save}>
          <label className="block text-sm font-semibold" htmlFor="emergency-phone">
            Emergency contact number (optional)
          </label>
          <input id="emergency-phone" name="emergencyPhone" type="tel" autoComplete="off"
            maxLength={32} defaultValue={phone ?? ''} disabled={saving} aria-invalid={!!error}
            aria-describedby={error ? 'emergency-error' : undefined}
            className="w-full rounded-xl border border-[#D5CBB8] bg-transparent px-4 py-3 dark:border-white/25" />
          {error && <p id="emergency-error" role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
          {phone && <p className="text-sm">Clear the field and save to remove the number.</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save number'}</Button>
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <p className="mt-4 flex items-center gap-2 font-medium">
          <Phone size={16} aria-hidden />{phone || 'Not provided'}
        </p>
      )}
      {notice && <p className="mt-2 text-sm" role="status">{notice}</p>}
    </section>
  );
}
