import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, STATUSES, TYPES } from '../utils/constants.js';
import { toDateInput } from '../utils/format.js';

const EMPTY = {
  type: 'lost',
  title: '',
  category: 'other',
  location: '',
  dateReported: '',
  description: '',
  contactName: '',
  contactInfo: '',
  imageUrl: '',
  status: 'open',
};

function validate(v) {
  const e = {};
  if (v.title.trim().length < 3) e.title = 'Title must be at least 3 characters';
  if (v.title.trim().length > 80) e.title = 'Title must be at most 80 characters';
  if (!v.location.trim()) e.location = 'Location is required';
  if (!v.description.trim()) e.description = 'Description is required';
  if (v.description.length > 500) e.description = 'Description must be at most 500 characters';
  if (!v.contactName.trim()) e.contactName = 'Contact name is required';
  if (!v.contactInfo.trim()) e.contactInfo = 'Contact info is required';
  if (v.imageUrl.trim() && !/^https?:\/\/\S+$/i.test(v.imageUrl.trim())) {
    e.imageUrl = 'Image URL must start with http:// or https://';
  }
  return e;
}

export default function ItemForm({
  initialValues,
  onSubmit,
  submitLabel = 'Save',
  submitting = false,
  serverError = '',
  serverFieldErrors = {},
  showStatus = false,
  cancelTo = '/',
}) {
  const [values, setValues] = useState({
    ...EMPTY,
    ...initialValues,
    dateReported: toDateInput(initialValues?.dateReported),
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSubmit({
      type: values.type,
      title: values.title.trim(),
      category: values.category,
      location: values.location.trim(),
      dateReported: values.dateReported || undefined,
      description: values.description.trim(),
      contactName: values.contactName.trim(),
      contactInfo: values.contactInfo.trim(),
      imageUrl: values.imageUrl.trim(),
      ...(showStatus ? { status: values.status } : {}),
    });
  };

  const err = (name) => errors[name] || serverFieldErrors[name];

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="field">
        <label htmlFor="type">Type</label>
        <select id="type" name="type" value={values.type} onChange={handleChange}>
          {TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label === 'Lost' ? 'Lost (I lost it)' : 'Found (I found it)'}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="title">Item name</label>
        <input id="title" name="title" value={values.title} onChange={handleChange} maxLength={80} placeholder="e.g. Black umbrella" />
        {err('title') && <span className="field-error">{err('title')}</span>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" value={values.category} onChange={handleChange}>
            {CATEGORIES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {err('category') && <span className="field-error">{err('category')}</span>}
        </div>
        <div className="field">
          <label htmlFor="dateReported">Date</label>
          <input id="dateReported" name="dateReported" type="date" value={values.dateReported} onChange={handleChange} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="location">Location</label>
        <input id="location" name="location" value={values.location} onChange={handleChange} maxLength={100} placeholder="e.g. Library 2nd floor" />
        {err('location') && <span className="field-error">{err('location')}</span>}
      </div>

      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" rows={4} value={values.description} onChange={handleChange} maxLength={500} placeholder="Color, brand, distinguishing marks, contents, etc." />
        <span className="field-hint">{values.description.length}/500</span>
        {err('description') && <span className="field-error">{err('description')}</span>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="contactName">Contact name</label>
          <input id="contactName" name="contactName" value={values.contactName} onChange={handleChange} maxLength={60} />
          {err('contactName') && <span className="field-error">{err('contactName')}</span>}
        </div>
        <div className="field">
          <label htmlFor="contactInfo">Contact info</label>
          <input id="contactInfo" name="contactInfo" value={values.contactInfo} onChange={handleChange} maxLength={100} placeholder="Phone, email, or FB name" />
          {err('contactInfo') && <span className="field-error">{err('contactInfo')}</span>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="imageUrl">Image URL (optional)</label>
        <input id="imageUrl" name="imageUrl" value={values.imageUrl} onChange={handleChange} placeholder="https://..." />
        {err('imageUrl') && <span className="field-error">{err('imageUrl')}</span>}
      </div>

      {showStatus && (
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" value={values.status} onChange={handleChange}>
            {STATUSES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-outline">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
