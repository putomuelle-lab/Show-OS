const COLUMNS = [
  ['Nombre', 'name'],
  ['Empresa', 'company'],
  ['Correo electrónico', 'email'],
  ['Teléfono', 'phone'],
  ['Tipo', 'type'],
  ['Notas', 'notes'],
  ['Fecha de alta', 'created_at']
];

function safeCell(value) {
  let text = value == null ? '' : String(value);
  // Neutraliza fórmulas en Excel/LibreOffice sin alterar el valor visible habitual.
  if (/^[\u0000-\u0020]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function contactsToCsv(contacts) {
  if (!Array.isArray(contacts)) throw new TypeError('contacts debe ser un array');
  const rows = [
    COLUMNS.map(([label]) => safeCell(label)).join(';'),
    ...contacts.map(contact => COLUMNS.map(([, key]) => safeCell(contact?.[key])).join(';'))
  ];
  return '\uFEFF' + rows.join('\r\n');
}
