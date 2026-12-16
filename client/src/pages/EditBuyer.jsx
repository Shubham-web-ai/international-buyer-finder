import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import BuyerForm from '../components/BuyerForm';
import { getBuyerById, updateBuyer } from '../services/api';

export default function EditBuyer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [buyer, setBuyer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getBuyerById(id);
        setBuyer(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load buyer.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleUpdate = async (formData) => {
    setSaving(true);
    setError('');
    try {
      await updateBuyer(id, formData);
      navigate('/buyers');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update buyer.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading buyer...
      </div>
    );
  }

  if (!buyer && error) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        <Link to="/buyers" className="text-sm text-brand-600 hover:underline">&larr; Back to buyers</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link to="/buyers" className="inline-flex items-center text-sm text-brand-600 hover:text-brand-700">
          <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to buyers
        </Link>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Edit Buyer</h2>
        <p className="mt-1 text-sm text-slate-600">
          Update details for <span className="font-medium text-slate-900">{buyer.companyName}</span>.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <BuyerForm
          initialValues={buyer}
          onSubmit={handleUpdate}
          submitLabel="Save Changes"
          saving={saving}
        />
      </div>
    </div>
  );
}
