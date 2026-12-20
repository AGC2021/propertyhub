import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, isManager } from '../auth';
import Dashboard from './portal/Dashboard';
import Properties from './portal/Properties';
import PropertyForm from './portal/PropertyForm';
import Leads from './portal/Leads';
import LeadDetail from './portal/LeadDetail';
import LogVisit from './portal/LogVisit';
import Users from './portal/Users';
import Settings from './portal/Settings';
import OwnerProposal from './portal/OwnerProposal';
import Agreements from './portal/Agreements';
import AgreementEditor from './portal/AgreementEditor';
import AgreementTemplate from './portal/AgreementTemplate';
import KycQueue from './portal/KycQueue';
import PropertyImport from './portal/PropertyImport';

export default function Portal() {
  const { user } = useAuth();
  const isOwner = user.role === 'owner';
  const links = [
    !isOwner && ['/app', 'Dashboard', true],
    ['/app/properties', isOwner ? 'My properties' : 'Properties'],
    ['/app/properties/new', 'Add property'],
    !isOwner && ['/app/visit', 'Log site visit'],
    !isOwner && ['/app/leads', 'Leads'],
    !isOwner && ['/app/owner-proposal', 'Owner proposal'],
    !isOwner && ['/app/agreements', 'Agreements'],
    !isOwner && ['/app/kyc', 'Document checks'],
    (isManager(user) || user.role === 'partner') && ['/app/users', user.role === 'partner' ? 'My team' : 'Team & partners'],
    user.role === 'superadmin' && ['/app/settings', 'Settings'],
    user.role === 'superadmin' && ['/app/agreement-template', 'Agreement template'],
  ].filter(Boolean);
  const nav = links.map(([to, text, end]) => <NavLink key={to} to={to} end={end ?? (to === '/app/properties' || to === '/app/agreements')}>{text}</NavLink>);

  return (
    <>
      <nav className="mobile-nav">{nav}</nav>
      <div className="layout">
        <aside className="side">
          <div className="small muted" style={{ padding: '4px 12px 10px' }}>{user.name}<br /><span className="badge">{user.role}</span></div>
          {nav}
        </aside>
        <main className="main">
          <Routes>
            <Route index element={isOwner ? <Navigate to="properties" replace /> : <Dashboard />} />
            <Route path="properties" element={<Properties />} />
            <Route path="properties/new" element={<PropertyForm />} />
            <Route path="properties/import" element={<PropertyImport />} />
            <Route path="properties/:id" element={<PropertyForm />} />
            <Route path="visit" element={<LogVisit />} />
            <Route path="leads" element={<Leads />} />
            <Route path="leads/:id" element={<LeadDetail />} />
            <Route path="users" element={<Users />} />
            <Route path="settings" element={<Settings />} />
            <Route path="owner-proposal" element={<OwnerProposal />} />
            <Route path="agreements" element={<Agreements />} />
            <Route path="agreements/:id" element={<AgreementEditor />} />
            <Route path="agreement-template" element={<AgreementTemplate />} />
            <Route path="kyc" element={<KycQueue />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
