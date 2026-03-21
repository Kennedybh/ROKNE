import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft, Plus, Trash2, Users, X, Loader2, AlertCircle,
} from 'lucide-react';

const BG = '#F8FAFC';
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';

const RELATIONS = ['Partner', 'Parent', 'Sibling', 'Spouse', 'Child', 'Friend', 'Colleague', 'Other'];
const MAX_CONTACTS = 3;

interface SavedContact {
  id?: string;
  name: string;
  relation: string;
  phone: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (name.slice(0, 2)).toUpperCase();
}

function Avatar({ name }: { name: string }) {
  const bg = [
    '#EEF2FF', '#E0E7FF', '#DDD6FE', '#EDE9FE',
  ];
  const seed = name.charCodeAt(0) % bg.length;
  return (
    <div
      style={{
        width: 44, height: 44, borderRadius: '50%',
        background: bg[seed],
        border: '1.5px solid rgba(79,70,229,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <span style={{
        fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15,
        color: INDIGO, letterSpacing: '-0.02em',
      }}>
        {initials(name)}
      </span>
    </div>
  );
}

interface AddModalProps {
  onSave: (c: SavedContact) => Promise<void>;
  onClose: () => void;
}

function AddModal({ onSave, onClose }: AddModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneValid, setPhoneValid] = useState(false);
  const [relation, setRelation] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [nameFocused, setNameFocused] = useState(false);
  const [relFocused, setRelFocused] = useState(false);

  const handleSave = async () => {
    setErr('');
    if (!name.trim()) { setErr('Full name is required.'); return; }
    if (!phone) { setErr('Phone number is required.'); return; }
    if (!phoneValid) { setErr('Please enter a valid international phone number.'); return; }
    setSaving(true);
    try {
      await onSave({ name: name.trim(), relation: relation || 'Other', phone });
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const fieldStyle = (focused: boolean): React.CSSProperties => ({
    background: '#F8FAFC',
    border: `1.5px solid ${focused ? INDIGO : BORDER}`,
    borderRadius: 12,
    transition: 'border-color 0.15s ease',
    overflow: 'hidden',
  });

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'transparent', border: 'none', outline: 'none',
    color: TEXT, fontFamily: 'Inter, sans-serif', fontSize: 15,
    padding: '0 16px', height: 48, boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 600,
    color: TEXT, display: 'block', marginBottom: 8,
  };

  return (
    <motion.div
      key="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(15,23,42,0.6)',
        backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        padding: '0 0 env(safe-area-inset-bottom)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: '100%', maxWidth: 480, background: '#FFFFFF',
          borderRadius: '28px 28px 0 0',
          padding: '8px 24px 40px',
          boxShadow: '0 -16px 60px rgba(0,0,0,0.15)',
        }}
      >
        {/* Pull handle */}
        <div style={{ width: 36, height: 4, borderRadius: 2, background: '#E2E8F0', margin: '12px auto 24px' }} />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 20, color: TEXT, margin: 0 }}>
              Add Trusted Contact
            </h2>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED, margin: '4px 0 0' }}>
              They'll be notified in an emergency
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ width: 36, height: 36, borderRadius: 10, background: '#F8FAFC', border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={16} color={MUTED} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Full Name */}
          <div>
            <label style={labelStyle}>Full Name</label>
            <div style={fieldStyle(nameFocused)}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sarah Connor"
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                style={inputStyle}
                autoFocus
              />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label style={labelStyle}>
              Phone Number <span style={{ color: '#94A3B8', fontWeight: 400 }}>(include country code)</span>
            </label>
            <PhoneInput
              value={phone}
              onChange={(e164, valid) => { setPhone(e164); setPhoneValid(valid); }}
            />
          </div>

          {/* Relationship */}
          <div>
            <label style={labelStyle}>Relationship</label>
            <div style={fieldStyle(relFocused)}>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                onFocus={() => setRelFocused(true)}
                onBlur={() => setRelFocused(false)}
                style={{ ...inputStyle, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none', color: relation ? TEXT : '#94A3B8' }}
              >
                <option value="" style={{ color: '#94A3B8' }}>Select relationship…</option>
                {RELATIONS.map((r) => <option key={r} value={r} style={{ color: TEXT }}>{r}</option>)}
              </select>
            </div>
          </div>

          {/* Error */}
          <AnimatePresence>
            {err && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 10, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', color: '#DC2626', fontSize: 13, fontFamily: 'Inter, sans-serif' }}
              >
                <AlertCircle size={14} style={{ flexShrink: 0 }} />
                {err}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: '100%', height: 52, borderRadius: 999, border: 'none',
              background: saving ? 'rgba(79,70,229,0.6)' : INDIGO,
              color: '#FFFFFF', cursor: saving ? 'not-allowed' : 'pointer',
              fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'background 0.15s ease',
              marginTop: 4,
            }}
          >
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : 'Save Contact'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ContactsSettings() {
  const { userId } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [contacts, setContacts] = useState<SavedContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchContacts = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${userId}/emergency-contacts`);
      const data = await res.json();
      if (Array.isArray(data)) setContacts(data);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const saveContacts = async (updated: SavedContact[]) => {
    if (!userId) throw new Error('Not authenticated');
    const res = await fetch(`/api/users/${userId}/emergency-contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contacts: updated.map(({ name, relation, phone }) => ({ name, relation: relation || 'Other', phone })) }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d?.message ?? 'Failed to save contacts.');
    }
  };

  const handleAdd = async (contact: SavedContact) => {
    const updated = [...contacts, contact];
    await saveContacts(updated);
    setContacts(updated);
    toast({ title: 'Contact added', description: `${contact.name} will be notified in an emergency.` });
  };

  const handleDelete = async (index: number) => {
    const contact = contacts[index];
    const confirmed = window.confirm(`Remove ${contact.name} from your emergency contacts?`);
    if (!confirmed) return;
    setDeleting(contact.name);
    try {
      const updated = contacts.filter((_, i) => i !== index);
      await saveContacts(updated);
      setContacts(updated);
      toast({ title: 'Contact removed', description: `${contact.name} has been removed.` });
    } catch {
      toast({ title: 'Error', description: 'Could not remove contact. Try again.' });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: BG }}>
      {/* Nav */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(248,250,252,0.95)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate('/settings')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '7px 14px', cursor: 'pointer', color: MUTED, fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500 }}
          >
            <ArrowLeft size={14} /> Settings
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: TEXT }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 600, margin: '0 auto', padding: '32px 20px 120px' }}>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
            <div style={{ width: 46, height: 46, borderRadius: 14, background: 'rgba(79,70,229,0.08)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Users size={20} color={INDIGO} />
            </div>
            <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 24, color: TEXT, margin: 0 }}>
              Emergency Contacts
            </h1>
          </div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: MUTED, lineHeight: 1.6, margin: 0, maxWidth: 480 }}>
            These trusted individuals will receive an instant SMS with your live GPS location if ROKNE detects a severe impact.
          </p>
        </motion.div>

        {/* Cap note */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 18 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: contacts.length >= MAX_CONTACTS ? '#10B981' : '#94A3B8', flexShrink: 0 }} />
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED }}>
            {contacts.length} of {MAX_CONTACTS} contacts added &mdash; You can add up to {MAX_CONTACTS} emergency contacts
          </span>
        </div>

        {/* Contact list */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 0' }}>
            <Loader2 size={26} color={INDIGO} className="animate-spin" />
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {contacts.length === 0 && !loading && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ textAlign: 'center', padding: '40px 24px', background: '#FFFFFF', borderRadius: 20, border: `1px solid ${BORDER}`, marginBottom: 16 }}
              >
                <Users size={36} color="#CBD5E1" style={{ marginBottom: 10 }} />
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: MUTED, margin: 0 }}>
                  No emergency contacts yet
                </p>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94A3B8', marginTop: 4 }}>
                  Add someone you trust below
                </p>
              </motion.div>
            )}

            {contacts.map((contact, idx) => (
              <motion.div
                key={`${contact.name}-${idx}`}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -24, scale: 0.97 }}
                transition={{ duration: 0.22 }}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 20,
                  padding: '16px 18px',
                  marginBottom: 12,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <Avatar name={contact.name} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 16, color: TEXT, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {contact.name}
                  </p>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED, margin: '3px 0 0' }}>
                    {contact.relation || 'Contact'} &bull; {contact.phone}
                  </p>
                </div>

                <button
                  onClick={() => handleDelete(idx)}
                  disabled={deleting === contact.name}
                  style={{
                    width: 36, height: 36, borderRadius: 10, border: 'none',
                    background: 'none', cursor: deleting === contact.name ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#94A3B8', flexShrink: 0, transition: 'background 0.15s, color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.07)';
                    (e.currentTarget as HTMLButtonElement).style.color = '#EF4444';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'none';
                    (e.currentTarget as HTMLButtonElement).style.color = '#94A3B8';
                  }}
                >
                  {deleting === contact.name
                    ? <Loader2 size={15} className="animate-spin" />
                    : <Trash2 size={16} />}
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}

        {/* Add contact — dashed card button, hidden at max */}
        {!loading && contacts.length < MAX_CONTACTS && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            onClick={() => setModalOpen(true)}
            style={{
              width: '100%',
              border: '2px dashed #CBD5E1',
              borderRadius: 20,
              padding: '18px 0',
              background: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              color: INDIGO, fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 15,
              cursor: 'pointer',
              transition: 'background 0.15s, border-color 0.15s',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(79,70,229,0.04)';
              (e.currentTarget as HTMLButtonElement).style.borderColor = INDIGO;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'none';
              (e.currentTarget as HTMLButtonElement).style.borderColor = '#CBD5E1';
            }}
          >
            <Plus size={18} />
            Add Trusted Contact
          </motion.button>
        )}

        {/* At-max message */}
        {!loading && contacts.length >= MAX_CONTACTS && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ textAlign: 'center', padding: '14px 0' }}
          >
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#10B981', fontWeight: 500 }}>
              ✓ Maximum contacts reached — your safety network is fully set up
            </p>
          </motion.div>
        )}
      </main>

      {/* Add modal */}
      <AnimatePresence>
        {modalOpen && (
          <AddModal onSave={handleAdd} onClose={() => setModalOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
