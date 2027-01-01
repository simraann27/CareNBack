import { useState } from 'react';
import type { Category, Details } from './vendorApi';

const fields: Record<string, string[]> = {
  doctor: ['Specialty', 'Qualifications', 'Medical registration number', 'Languages'],
  hospital: ['Facility registration', 'Departments', 'Accreditation or licensing authority'],
  pharmacy: ['Pharmacy licence', 'Dispensing services'],
  hotel: ['Property type', 'Room types', 'Accessibility arrangements'],
  'diagnostic-lab': [
    'Laboratory registration',
    'Test categories',
    'Accreditation or licensing authority',
  ],
  'travel-agency': ['Agency registration', 'Travel services', 'Destinations served'],
  'travel-transport': ['Operating licence', 'Vehicle types', 'Coverage area'],
  other: ['Service type', 'Experience and qualifications'],
};

export type Business = {
  business_name: string;
  contact_phone: string | null;
  city_label: string | null;
  email: string | null;
  website_url: string | null;
  professional_details: Details;
};
export function BusinessFields({
  categories,
  profile,
  selected,
  locked = false,
}: {
  categories: Category[];
  profile?: Business | null;
  selected: string[];
  locked?: boolean;
}) {
  const [ids, setIds] = useState(locked ? selected : selected.slice(0, 1));
  return (
    <>
      {!locked && (
        <label>
          Provider type
          <select
            required
            name="category"
            value={ids[0] ?? ''}
            onChange={(e) => setIds([e.target.value])}
          >
            <option value="">Select your provider type</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {!categories.length && (
            <span role="status">Registration opens when service categories are available.</span>
          )}
        </label>
      )}
      <div className="vendor-grid">
        <label>
          Business or professional name
          <input
            required
            name="business"
            minLength={2}
            maxLength={150}
            defaultValue={profile?.business_name}
          />
        </label>
        <label>
          City
          <input
            required
            name="city"
            minLength={2}
            maxLength={100}
            defaultValue={profile?.city_label ?? ''}
          />
        </label>
        <label>
          Business phone
          <input
            required
            type="tel"
            name="phone"
            minLength={6}
            maxLength={32}
            defaultValue={profile?.contact_phone ?? ''}
          />
        </label>
        <label>
          Business email (optional)
          <input type="email" name="email" maxLength={254} defaultValue={profile?.email ?? ''} />
        </label>
        <label>
          Website (optional)
          <input
            type="url"
            name="website"
            placeholder="https://"
            pattern="https://.+"
            maxLength={500}
            defaultValue={profile?.website_url ?? ''}
          />
        </label>
      </div>
      {categories
        .filter((c) => ids.includes(c.id))
        .map((c) => (
          <fieldset key={c.id} className="border-t border-current/15 pt-4">
            <legend className="pr-3 font-semibold">{c.name}</legend>
            <div className="vendor-grid">
              {(fields[c.slug] ?? fields.other).map((label) => (
                <label key={label}>
                  {label}
                  <input
                    required
                    name={'detail:' + c.id + ':' + label}
                    maxLength={500}
                    defaultValue={profile?.professional_details?.[c.id]?.[label] ?? ''}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
    </>
  );
}
