import React, { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { Field, Modal } from './ui';
import type { Customer } from '../lib/types';

type Props = {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
};

export default function CustomerForm({ open, onClose, customer }: Props) {
  const { data, addCustomer, updateCustomer, toast } = useStore();
  const [form, setForm] = useState({
    name: '', company: '', email: '', phone: '', status: 'lead' as Customer['status'],
    segment: 'SMB' as Customer['segment'], ownerId: data.members[0]?.id ?? 'm1',
    website: '', location: '', tags: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (customer) {
      setForm({
        name: customer.name, company: customer.company, email: customer.email, phone: customer.phone,
        status: customer.status, segment: customer.segment, ownerId: customer.ownerId,
        website: customer.website, location: customer.location, tags: customer.tags.join(', '),
      });
    } else {
      setForm({
        name: '', company: '', email: '', phone: '', status: 'lead', segment: 'SMB',
        ownerId: data.members[0]?.id ?? 'm1', website: '', location: '', tags: '',
      });
    }
  }, [open, customer, data.members]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim()) {
      setError('Name and company are required.');
      return;
    }
    const payload = {
      ...form,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (customer) {
      updateCustomer(customer.id, payload);
      toast(`${form.name} updated.`);
    } else {
      const res = addCustomer(payload);
      if (!res.ok) {
        setError(res.error ?? 'Could not create customer.');
        return;
      }
      toast(`${form.name} added to your workspace.`);
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={customer ? 'Edit customer' : 'New customer'}
      subtitle={customer ? 'Update the account details and ownership.' : 'Add a lead or customer to your workspace.'}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="customer-form" type="submit">{customer ? 'Save changes' : 'Create customer'}</button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Contact name *">
            <input className="input" value={form.name} onChange={set('name')} placeholder="Jane Cooper" autoFocus />
          </Field>
          <Field label="Company *">
            <input className="input" value={form.company} onChange={set('company')} placeholder="Acme Inc." />
          </Field>
          <Field label="Email">
            <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="jane@acme.com" />
          </Field>
          <Field label="Phone">
            <input className="input" value={form.phone} onChange={set('phone')} placeholder="+1 (555) 000-0000" />
          </Field>
          <Field label="Status">
            <select className="select" value={form.status} onChange={set('status')}>
              <option value="lead">Lead</option>
              <option value="customer">Customer</option>
              <option value="churned">Churned</option>
            </select>
          </Field>
          <Field label="Segment">
            <select className="select" value={form.segment} onChange={set('segment')}>
              <option>Enterprise</option>
              <option>SMB</option>
              <option>Startup</option>
              <option>Agency</option>
            </select>
          </Field>
          <Field label="Owner">
            <select className="select" value={form.ownerId} onChange={set('ownerId')}>
              {data.members.map((mem) => (
                <option key={mem.id} value={mem.id}>{mem.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Location">
            <input className="input" value={form.location} onChange={set('location')} placeholder="Austin, TX" />
          </Field>
          <Field label="Website">
            <input className="input" value={form.website} onChange={set('website')} placeholder="acme.com" />
          </Field>
          <Field label="Tags" hint="Comma separated">
            <input className="input" value={form.tags} onChange={set('tags')} placeholder="Inbound, Enterprise" />
          </Field>
        </div>
        {error && (
          <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>
        )}
      </form>
    </Modal>
  );
}
