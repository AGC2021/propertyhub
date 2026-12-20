import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, downloadFile } from '../../api';

export default function PropertyImport() {
  const [file, setFile] = useState(null);
  const [check, setCheck] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const send = async (dryRun) => {
    const form = new FormData();
    form.append('file', file);
    setBusy(dryRun ? 'Checking...' : 'Importing...'); setError('');
    try {
      const data = await api('/properties/import' + (dryRun ? '?dryRun=1' : ''), { method: 'POST', form });
      if (dryRun) { setCheck(data); setResult(null); } else { setResult(data); setCheck(null); }
    } catch (e) { setError(e.message); }
    setBusy('');
  };

  const template = () => downloadFile('/properties/import-template.xlsx', 'property-import-template.xlsx').catch((e) => setError(e.message));
  const pick = (e) => { setFile(e.target.files[0] || null); setCheck(null); setResult(null); };

  const RowIssues = ({ rows }) => (
    <div className="table-wrap"><table>
      <thead><tr><th>Row</th><th>Property</th><th>Owner</th><th>Problems</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.rowNumber}>
          <td>{r.rowNumber}</td><td>{r.title || '-'}</td><td>{r.owner || '-'}</td>
          <td className="small">
            {r.errors.map((m, i) => <div key={'e' + i} className="error">✕ {m}</div>)}
            {r.warnings.map((m, i) => <div key={'w' + i} className="muted">! {m}</div>)}
            {!r.errors.length && !r.warnings.length && <span className="badge green">Ready</span>}
          </td>
        </tr>
      ))}</tbody>
    </table></div>
  );

  return (
    <div className="grid" style={{ gap: 14 }}>
      <div className="row"><h2 style={{ margin: 0 }}>Import properties from Excel</h2><div className="spacer" /><Link className="btn ghost" to="/app/properties">Back to properties</Link></div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>1. Download the template</h3>
        <p className="small muted">One row per property. Columns with * are required. Dropdown columns only accept the listed values, and the Help sheet explains every column. Photos can be links (https) separated by commas, or uploaded later from the property page.</p>
        <button className="btn" onClick={template}>Download template (.xlsx)</button>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>2. Upload and check</h3>
        <p className="small muted">Up to 1000 rows per file (.xlsx or .csv). Checking saves nothing; it shows which rows are ready and what to fix.</p>
        <div className="row">
          <input type="file" accept=".xlsx,.csv" onChange={pick} style={{ maxWidth: 360 }} />
          <button className="btn" disabled={!file || !!busy} onClick={() => send(true)}>{busy === 'Checking...' ? busy : 'Check file'}</button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>

      {check && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>3. Review</h3>
          <p><b>{check.summary.total}</b> rows · <span className="badge green">{check.summary.valid} ready</span> <span className={check.summary.invalid ? 'badge orange' : 'badge'}>{check.summary.invalid} need fixes</span></p>
          {check.summary.unknownColumns?.length > 0 && <p className="small muted">Ignored columns: {check.summary.unknownColumns.join(', ')}</p>}
          <RowIssues rows={check.rows} />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn" disabled={!check.summary.valid || !!busy} onClick={() => send(false)}>{busy === 'Importing...' ? busy : `Import ${check.summary.valid} ready row${check.summary.valid === 1 ? '' : 's'}`}</button>
            {check.summary.invalid > 0 && <span className="small muted">Rows with problems are skipped. Fix them in the sheet and upload again later; already imported units are detected as duplicates.</span>}
          </div>
        </div>
      )}

      {result && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Imported {result.summary.created} of {result.summary.total} rows</h3>
          {result.ownerLogins?.length > 0 && (
            <div className="card" style={{ background: '#fff8e6' }}>
              <b>Owner logins created</b>
              <p className="small muted">These temporary passwords are shown only once. Share them with the owners and ask them to change the password after signing in.</p>
              <div className="table-wrap"><table>
                <thead><tr><th>Owner</th><th>Email</th><th>Temporary password</th></tr></thead>
                <tbody>{result.ownerLogins.map((l) => <tr key={l.email}><td>{l.name}</td><td>{l.email}</td><td><code>{l.password}</code></td></tr>)}</tbody>
              </table></div>
            </div>
          )}
          <div className="table-wrap" style={{ marginTop: 10 }}><table>
            <thead><tr><th>Row</th><th>Property</th><th>Code</th><th>Info</th></tr></thead>
            <tbody>{result.created.map((p) => (
              <tr key={p._id}><td>{p.rowNumber}</td><td><Link to={`/app/properties/${p._id}`}>{p.title}</Link></td><td>{p.code}</td>
                <td>{p.infoStatus === 'complete' ? <span className="badge green">Complete</span> : <span className="badge orange">Pending info</span>}</td></tr>
            ))}</tbody>
          </table></div>
          {result.rows?.length > 0 && <><h4>Not imported</h4><RowIssues rows={result.rows} /></>}
        </div>
      )}
    </div>
  );
}
