import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  ClipboardList,
  FileText,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  Pill,
  Send,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { homePathForRole } from '../utils/format';

export const WelcomePage: React.FC = () => {
  const { user, loading } = useAuth();
  const [contactNotice, setContactNotice] = useState(false);
  if (!loading && user) {
    return <Navigate to={user.mustChangePassword ? '/change-password' : homePathForRole(user.role)} replace />;
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link to="/" className="landing-brand" aria-label="SHMS home">
          <span className="brand-mark">SH</span>
          <span>
            <strong>SHMS</strong>
            <small>Hospital Management System</small>
          </span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#about">About</a>
          <a href="#gallery">Gallery</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="landing-actions">
          <Link to="/login" className="landing-sign-in">Log in</Link>
          <Link to="/register" className="btn btn-teal btn-sm">Book appointment</Link>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero landing-hero-photo" id="home">
          <img
            className="landing-hero-image"
            src="/images/hospital-hero.jpg"
            alt=""
            fetchPriority="high"
          />
          <div className="landing-hero-overlay" />
          <div className="landing-hero-content">
            <span className="eyebrow"><HeartPulse size={15} /> Your health, our priority</span>
            <h1>Hospital<br />Management<br /><span>System</span></h1>
            <p>
              A modern care experience that brings your appointments, care team, and health journey together.
            </p>
            <div className="landing-hero-actions">
              <Link to="/register" className="btn btn-teal">
                Book appointment <ArrowRight size={17} />
              </Link>
              <Link to="/login" className="btn btn-hero-outline">Enter portal</Link>
            </div>
          </div>
        </section>

        <section className="landing-section portal-login-section" id="portal-login">
          <div className="landing-section-heading landing-content">
            <div>
              <span className="eyebrow landing-eyebrow">Your care, connected</span>
              <h2>Portal Logins</h2>
            </div>
            <p>Choose your portal to access the right tools for your role.</p>
          </div>
          <div className="portal-card-grid landing-content">
            <article className="portal-entry-card">
              <img className="portal-card-image" src="/images/patient-portal.png" alt="Doctor caring for a patient in hospital" loading="lazy" />
              <div className="portal-card-content">
                <h3>Patient</h3>
                <p>Book appointments, review prescriptions, and stay on top of your care.</p>
                <div className="portal-card-actions">
                  <Link to="/login" className="btn btn-teal btn-sm">Patient login</Link>
                  <Link to="/register" className="portal-entry-link">Create account</Link>
                </div>
              </div>
            </article>
            <article className="portal-entry-card">
              <img className="portal-card-image" src="/images/doctor-portal.jpg" alt="Doctor ready to care for patients" loading="lazy" />
              <div className="portal-card-content">
                <h3>Doctor</h3>
                <p>Manage appointments, availability, and patient follow-ups.</p>
                <Link to="/login" className="btn btn-teal btn-sm">Doctor login</Link>
              </div>
            </article>
            <article className="portal-entry-card">
              <img className="portal-card-image" src="/images/admin-portal.jpg" alt="Hospital medical team working together" loading="lazy" />
              <div className="portal-card-content">
                <h3>Admin</h3>
                <p>Coordinate doctors, services, appointments, and hospital operations.</p>
                <Link to="/login" className="btn btn-teal btn-sm">Admin login</Link>
              </div>
            </article>
          </div>
        </section>

        <section className="landing-section landing-services" id="services">
          <div className="landing-content">
            <div className="landing-section-heading">
              <div>
                <span className="eyebrow landing-eyebrow">Care under one roof</span>
                <h2>Key Services</h2>
              </div>
              <p>Quality healthcare services, supported by a coordinated care team.</p>
            </div>
            <div className="landing-service-grid">
              <article className="landing-service-card"><span className="service-icon"><HeartPulse size={19} /></span><h3>Cardiology</h3><p>Heart health consultations and follow-up care.</p></article>
              <article className="landing-service-card"><span className="service-icon service-icon-blue"><Activity size={19} /></span><h3>Orthopedics</h3><p>Support for bone, joint, and mobility concerns.</p></article>
              <article className="landing-service-card"><span className="service-icon service-icon-green"><Stethoscope size={19} /></span><h3>Neurology</h3><p>Specialist care for neurological health.</p></article>
              <article className="landing-service-card"><span className="service-icon service-icon-blue"><Pill size={19} /></span><h3>Pharmacy &amp; Billing</h3><p>Keep treatment and payment information organized.</p></article>
              <article className="landing-service-card"><span className="service-icon"><FileText size={19} /></span><h3>Prescription Records</h3><p>Access finalized prescriptions from your portal.</p></article>
              <article className="landing-service-card"><span className="service-icon service-icon-green"><ShieldCheck size={19} /></span><h3>Quality Treatment</h3><p>Care teams working together around each patient.</p></article>
            </div>
          </div>
        </section>

        <section className="landing-section landing-about" id="about">
          <div className="landing-content about-layout">
            <div className="about-image-wrap">
              <img src="/images/about-care.jpg" alt="A clean, modern dental care room" loading="lazy" />
              <span className="about-image-badge"><HeartPulse size={17} /> Care focused on you</span>
            </div>
            <div className="about-copy">
              <span className="eyebrow landing-eyebrow">About our hospital</span>
              <h2>About Us</h2>
              <p>
                The Smart Hospital Management System brings patients, doctors, and hospital teams together through a clear, connected care experience.
              </p>
              <p>
                Find a specialist, book an available appointment, and keep track of your visits and prescriptions from one secure portal.
              </p>
              <ul className="about-points">
                <li><ShieldCheck size={17} /> Secure role-based portals</li>
                <li><CalendarCheck size={17} /> Convenient appointment booking</li>
                <li><ClipboardList size={17} /> Care details organized in one place</li>
              </ul>
              <Link to="/register" className="btn btn-teal btn-sm">Get started <ArrowRight size={15} /></Link>
            </div>
          </div>
        </section>

        <section className="landing-section landing-gallery" id="gallery">
          <div className="landing-content">
            <div className="landing-section-heading">
              <div>
                <span className="eyebrow landing-eyebrow">Care in focus</span>
                <h2>Hospital Gallery</h2>
              </div>
              <p>A look at the people, spaces, and care that make up a hospital visit.</p>
            </div>
            <div className="hospital-gallery-grid">
              <figure><img src="/images/gallery-clinic.jpg" alt="Modern dental treatment room" loading="lazy" /><figcaption>Modern facilities</figcaption></figure>
              <figure><img src="/images/gallery-doctor.jpg" alt="Doctor reviewing a patient's dental scans" loading="lazy" /><figcaption>Specialist care</figcaption></figure>
              <figure><img src="/images/gallery-stethoscope.jpg" alt="Stethoscope ready for a consultation" loading="lazy" /><figcaption>Everyday care</figcaption></figure>
              <figure><img src="/images/gallery-patient.jpg" alt="Caregiver holding a patient's hand" loading="lazy" /><figcaption>Here for you</figcaption></figure>
              <figure><img src="/images/gallery-care.jpg" alt="Surgical team working together" loading="lazy" /><figcaption>Expert teams</figcaption></figure>
              <figure><img src="/images/gallery-dentistry.jpg" alt="Patient receiving dental treatment" loading="lazy" /><figcaption>Patient wellbeing</figcaption></figure>
            </div>
          </div>
        </section>

        <section className="landing-section landing-contact" id="contact">
          <div className="landing-content contact-layout">
            <div className="contact-details">
              <span className="eyebrow landing-eyebrow">We’re here to help</span>
              <h2>Contact Details</h2>
              <p>For hospital-specific contact information, please check with your hospital administrator.</p>
              <div className="contact-detail-row"><span><MapPin size={17} /></span><div><strong>Hospital location</strong><small>Contact your hospital administrator</small></div></div>
              <div className="contact-detail-row"><span><Phone size={17} /></span><div><strong>Phone support</strong><small>Contact details not configured</small></div></div>
              <div className="contact-detail-row"><span><Mail size={17} /></span><div><strong>Email support</strong><small>Contact details not configured</small></div></div>
              <Link to="/login" className="contact-portal-link">Go to your patient portal <ArrowRight size={15} /></Link>
            </div>
            <form
              className="contact-form"
              onSubmit={(event) => {
                event.preventDefault();
                setContactNotice(true);
              }}
            >
              <p className="contact-form-notice">Demo only: this form is not connected to a messaging service. Do not enter sensitive information.</p>
              <div className="contact-form-row">
                <div className="field"><label htmlFor="contact-name">Name</label><input className="input" id="contact-name" name="name" autoComplete="name" required /></div>
                <div className="field"><label htmlFor="contact-email">Email</label><input className="input" id="contact-email" name="email" type="email" autoComplete="email" required /></div>
              </div>
              <div className="field"><label htmlFor="contact-phone">Phone number</label><input className="input" id="contact-phone" name="phone" type="tel" autoComplete="tel" /></div>
              <div className="field"><label htmlFor="contact-message">Message</label><textarea className="textarea" id="contact-message" name="message" rows={4} required /></div>
              {contactNotice && <p className="contact-form-notice" role="status">No message was sent because this contact form is demo-only.</p>}
              <button type="submit" className="btn btn-teal btn-sm"><Send size={15} /> Send message</button>
            </form>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© SHMS · Smart Hospital Management System</span>
        <nav aria-label="Footer navigation">
          <a href="#services">Services</a>
          <a href="#about">About</a>
          <a href="#gallery">Gallery</a>
          <a href="#contact">Contact</a>
          <Link to="/login">Login</Link>
        </nav>
        <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">Photo license</a>
      </footer>
    </div>
  );
};

export const ForbiddenPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="auth-page">
      <div className="auth-card stack" style={{ textAlign: 'center' }}>
        <h1>403 — Access Denied</h1>
        <p className="muted">You do not have permission to view this page.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link to={user ? homePathForRole(user.role) : '/login'} className="btn btn-primary">
            Go to your portal
          </Link>
        </div>
      </div>
    </div>
  );
};

export const NotFoundPage: React.FC = () => (
  <div className="auth-page">
    <div className="auth-card stack" style={{ textAlign: 'center' }}>
      <h1>404 — Not Found</h1>
      <p className="muted">The requested page does not exist.</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link to="/" className="btn btn-primary">Return home</Link>
      </div>
    </div>
  </div>
);
