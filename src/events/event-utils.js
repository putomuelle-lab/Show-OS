export function buildEventPayload(form) {
  const title = String(form?.title || '').trim();
  const startsAt = String(form?.starts_at || '');
  const endsAt = String(form?.ends_at || '');
  if (title.length < 2 || title.length > 160) return { error: 'El título debe tener entre 2 y 160 caracteres.' };
  if (!startsAt) return { error: 'La fecha de inicio es obligatoria.' };
  const startDate = new Date(startsAt);
  if (Number.isNaN(startDate.getTime())) return { error: 'La fecha de inicio no es válida.' };
  const endDate = endsAt ? new Date(endsAt) : null;
  if (endsAt && (!endDate || Number.isNaN(endDate.getTime()))) return { error: 'La fecha de fin no es válida.' };
  if (endDate && endDate < startDate) return { error: 'La fecha de fin no puede ser anterior al inicio.' };
  return {
    payload: {
      title,
      client_name: String(form.client_name || '').trim() || null,
      venue: String(form.venue || '').trim() || null,
      starts_at: startDate.toISOString(),
      ends_at: endDate ? endDate.toISOString() : null,
      status: form.status || 'draft',
      notes: String(form.notes || '').trim() || null
    }
  };
}
