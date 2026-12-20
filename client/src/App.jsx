import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './auth';
import Home from './pages/Home';
import PropertyPublic from './pages/PropertyPublic';
import Login from './pages/Login';
import Portal from './pages/Portal';
import AgreementReview from './pages/AgreementReview';
import DocumentUpload from './pages/DocumentUpload';
import Landing from './site/Landing';
import { ServicePage, ServicesIndex } from './site/ServicePages';
import { About, Contact, Owners } from './site/InfoPages';
import { BrandProvider, Footer, Header } from './site/Layout';

function RequirePortal({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="container">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'renter') return <Navigate to="/" replace />;
  return children;
}

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const inPortal = pathname.startsWith('/app');
  return (
    <BrandProvider>
      <ScrollTop />
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/properties" element={<Home />} />
        <Route path="/p/:code" element={<PropertyPublic />} />
        <Route path="/services" element={<ServicesIndex />} />
        <Route path="/services/:slug" element={<ServicePage />} />
        <Route path="/owners" element={<Owners />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/agreement/:token" element={<AgreementReview />} />
        <Route path="/documents/:token" element={<DocumentUpload />} />
        <Route path="/app/*" element={<RequirePortal><Portal /></RequirePortal>} />
        <Route path="*" element={<div className="container section"><h2>Page not found</h2><Link to="/">Go home</Link></div>} />
      </Routes>
      {!inPortal && <Footer />}
    </BrandProvider>
  );
}
