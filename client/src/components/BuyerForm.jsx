import { useState, useEffect } from 'react';

const emptyForm = {
  companyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  country: '',
  city: '',
  website: '',
  industry: '',
  productInterest: '',
  status: 'New',
  source: 'Manual Entry',
  notes: '',
};

const STATUSES = ['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'];

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Reusable form for creating or editing a buyer (manual entry).
 * - initialValues: pre-fill the form (used when editing)
 * - onSubmit: called with the form data when the user submits
 * - submitLabel: text for the submit button
 * - saving: disables the button while the request is in flight
 */
export default function BuyerForm({ initialValues, onSubmit, submitLabel, saving }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  // When initialValues arrive (e.g. after fetching a buyer), populate the form
  useEffect(() => {
    if (initialValues) {
      setForm({
        companyName: initialValues.companyName || '',
        contactPerson: initialValues.contactPerson || '',
        email: initialValues.email || '',
        phone: initialValues.phone || '',
        country: initialValues.country || '',
        city: initialValues.city || '',
        website: initialValues.website || '',
        industry: initialValues.industry || '',
        productInterest: initialValues.productInterest || '',
        status: initialValues.status || 'New',
        source: initialValues.source || 'Manual Entry',
        notes: initialValues.notes || '',
      });
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear the field error as the user types
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.companyName.trim()) next.companyName = 'Company name is required.';
    if (!form.country.trim()) next.country = 'Country is required.';
    if (form.email.trim() && !isValidEmail(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    // Light website check (optional field) - accept common formats
    if (form.website.trim()) {
      try {
        // Allow values like example.com by prepending https:// for validation
        const value = form.website.trim().startsWith('http')
          ? form.website.trim()
          : `https://${form.website.trim()}`;
        new URL(value);
      } catch {
        next.website = 'Please enter a valid website (e.g. https://example.com).';
      }
    }
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // Normalize website: if user entered "example.com", store as "https://example.com"
    const payload = { ...form };
    if (payload.website.trim() && !/^https?:\/\//i.test(payload.website.trim())) {
      payload.website = `https://${payload.website.trim()}`;
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="companyName">
            Company Name <span className="text-red-500">*</span>
          </label>
          <input
            id="companyName"
            name="companyName"
            className={`input ${errors.companyName ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
            value={form.companyName}
            onChange={handleChange}
            placeholder="e.g. Acme Imports Ltd."
            required
          />
          {errors.companyName && <p className="mt-1 text-xs text-red-600">{errors.companyName}</p>}
        </div>

        <div>
          <label className="label" htmlFor="contactPerson">
            Contact Person
          </label>
          <input
            id="contactPerson"
            name="contactPerson"
            className="input"
            value={form.contactPerson}
            onChange={handleChange}
            placeholder="Full name"
          />
        </div>

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className={`input ${errors.email ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
            value={form.email}
            onChange={handleChange}
            placeholder="buyer@company.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>

        <div>
          <label className="label" htmlFor="phone">
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            className="input"
            value={form.phone}
            onChange={handleChange}
            placeholder="+1 555 000 0000"
          />
        </div>

        <div>
          <label className="label" htmlFor="country">
            Country <span className="text-red-500">*</span>
          </label>
          <input
            id="country"
            name="country"
            className={`input ${errors.country ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
            value={form.country}
            onChange={handleChange}
            placeholder="e.g. Germany"
            required
          />
          {errors.country && <p className="mt-1 text-xs text-red-600">{errors.country}</p>}
        </div>

        <div>
          <label className="label" htmlFor="city">
            City
          </label>
          <input
            id="city"
            name="city"
            className="input"
            value={form.city}
            onChange={handleChange}
            placeholder="e.g. Berlin"
          />
        </div>

        <div>
          <label className="label" htmlFor="website">
            Website
          </label>
          <input
            id="website"
            name="website"
            className={`input ${errors.website ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
            value={form.website}
            onChange={handleChange}
            placeholder="https://example.com"
          />
          {errors.website && <p className="mt-1 text-xs text-red-600">{errors.website}</p>}
        </div>

        <div>
          <label className="label" htmlFor="industry">
            Industry
          </label>
          <input
            id="industry"
            name="industry"
            className="input"
            value={form.industry}
            onChange={handleChange}
            placeholder="e.g. Food & Beverage"
          />
        </div>

        <div>
          <label className="label" htmlFor="productInterest">
            Product Interest
          </label>
          <input
            id="productInterest"
            name="productInterest"
            className="input"
            value={form.productInterest}
            onChange={handleChange}
            placeholder="e.g. Cotton textiles"
          />
        </div>

        <div>
          <label className="label" htmlFor="status">
            Status
          </label>
          <select
            id="status"
            name="status"
            className="input"
            value={form.status}
            onChange={handleChange}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="label" htmlFor="source">
            Source
          </label>
          <input
            id="source"
            name="source"
            className="input"
            value={form.source}
            onChange={handleChange}
            placeholder="e.g. Manual Entry, Trade fair, Website"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          className="input min-h-[120px]"
          value={form.notes}
          onChange={handleChange}
          placeholder="Any extra details about this buyer..."
        />
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </button>
        <p className="text-xs text-slate-500">
          <span className="text-red-500">*</span> Required fields
        </p>
      </div>
    </form>
  );
}
