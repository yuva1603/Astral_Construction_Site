import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useDispatch } from 'react-redux';
import { submitEnquiry } from '../../store/enquirySlice';
import { PROJECT_OPTIONS } from '../../data/site';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  email: z.string().trim().email('Enter an email address like name@example.com'),
  phone: z.string().trim().regex(/^[0-9+() -]{8,20}$/, 'Enter a phone number with at least 8 digits'),
  city: z.string().trim().max(100, 'Use a shorter name'),
  projectInterested: z.string().min(1, 'Choose a project'),
  message: z.string().max(2000, 'Keep the message under 2,000 characters')
});

const Field = ({ label, error, children }) => (
  <label className="field">
    {label}
    {children}
    {error && <span className="error" role="alert">{error.message}</span>}
  </label>
);

export const EnquiryForm = ({ type = 'general', topic = 'General enquiry', cityLabel = 'City (optional)', button = 'Send enquiry' }) => {
  const dispatch = useDispatch();
  const [result, setResult] = useState(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', city: '', projectInterested: topic, message: '' }
  });
  const input = (name) => ({ ...register(name), 'aria-invalid': Boolean(errors[name]) });

  const onSubmit = async (data) => {
    setResult(null);
    try {
      await dispatch(submitEnquiry({ ...data, type })).unwrap();
      reset();
      setResult({ ok: true, text: `Enquiry sent. Thank you, ${data.name}.` });
    } catch (err) {
      setResult({ ok: false, text: `Your enquiry was not sent. ${err || 'Please try again.'}` });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field label="Name" error={errors.name}><input type="text" autoComplete="name" {...input('name')} /></Field>
      <Field label="Phone" error={errors.phone}><input type="tel" autoComplete="tel" {...input('phone')} /></Field>
      <Field label="Email" error={errors.email}><input type="email" autoComplete="email" {...input('email')} /></Field>
      <Field label={cityLabel} error={errors.city}><input type="text" {...input('city')} /></Field>
      <div className="sm:col-span-2">
        <Field label="I'm asking about" error={errors.projectInterested}>
          <select {...input('projectInterested')}>
            {!PROJECT_OPTIONS.some((o) => o.value === topic) && <option value={topic}>{topic}</option>}
            {PROJECT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Message (optional)" error={errors.message}><textarea rows={4} {...input('message')} /></Field>
      </div>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" className="btn" disabled={isSubmitting}>{isSubmitting ? 'Sending…' : button}</button>
        <p className="text-mute text-[0.95rem]">Demo site: please don&apos;t enter real personal details.</p>
      </div>
      {result && <p role={result.ok ? 'status' : 'alert'} className={`sm:col-span-2 font-semibold ${result.ok ? 'text-sea' : 'text-[#b3261e]'}`}>{result.text}</p>}
    </form>
  );
};

export default EnquiryForm;
