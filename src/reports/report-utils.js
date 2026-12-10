function csvCell(value){
  let text=value==null?'':String(value);
  if(/^[\u0000-\u0020]*[=+@-]/.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
export function summaryToCsv(rows){
  if(!Array.isArray(rows))throw new TypeError('rows debe ser un array');
  const header=['Área','Indicador','Valor','Estado'];
  return '\uFEFF'+[header,...rows.map(row=>[row.area,row.metric,row.value,row.status])].map(line=>line.map(csvCell).join(';')).join('\r\n');
}
