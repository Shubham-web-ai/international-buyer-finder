import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import BuyerForm from '../components/BuyerForm';
import { createBuyer } from '../services/api';

export default function AddBuyer() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (formData) => {
    setSaving(true);
    setError('');
    try {
      await createBuyer(formData);
      navigate('/buyers');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create buyer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/buyers" className="inline-flex items-center text-sm text-brand-600 hover:text-brand-700">
            <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to buyers
          </Link>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Add New Buyer</h2>
          <p className="mt-1 text-sm text-slate-600">Create a new international buyer record in your pipeline.</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <BuyerForm onSubmit={handleCreate} submitLabel="Create Buyer" saving={saving} />
      </div>
    </div>
  );
}
