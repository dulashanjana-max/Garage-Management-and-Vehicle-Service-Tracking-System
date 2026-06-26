import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Testimonials from './Testimonials';
import '../styles/LandingPage.css';

/* ─── Data ─────────────────────────────────────────────────────────────── */
const SERVICES = [
  {
    icon: '🔧',
    title: 'Running Repairs',
    desc: 'Day-to-day running repairs on all vehicle brands using genuine parts by certified technicians.',
  },
  {
    icon: '⚙️',
    title: 'Full Service',
    desc: 'Comprehensive vehicle service using manufacturer-recommended oils and OEM components.',
  },
  {
    icon: '🔬',
    title: 'Engine Tune-Up',
    desc: 'Electronic injector cleaning and precision tune-ups for petrol and diesel engines.',
  },
  {
    icon: '💥',
    title: 'Collision Repairs',
    desc: 'Frame straightening and premium repaint with a 3-year warranty on all paint jobs.',
  },
  {
    icon: '✨',
    title: 'Vehicle Detailing',
    desc: 'Professional detailing using world-class chemicals to make your vehicle look brand new.',
  },
  {
    icon: '🛞',
    title: 'Wheel & Alignment',
    desc: 'Computerised wheel balancing and four-wheel alignment for all vehicle types.',
  },
];

const STATS = [
  { value: '500+', label: 'Vehicles Serviced' },
  { value: '50+', label: 'Certified Technicians' },
  { value: '15+', label: 'Years Experience' },
  { value: '98%', label: 'Customer Satisfaction' },
];

const WHY_US = [
  { icon: '🏆', title: 'Genuine Parts Only', desc: 'We source OEM parts directly from manufacturers — no cheap substitutes.' },
  { icon: '💻', title: 'Digital Tracking', desc: 'Real-time job-card updates so you always know the status of your vehicle.' },
  { icon: '👨‍🔧', title: 'Certified Technicians', desc: 'Every technician is professionally trained and manufacturer-certified.' },
  { icon: '⏱️', title: 'On-Time Delivery', desc: 'Strict scheduling and proactive communication to respect your time.' },
];

/* ─── Component ─────────────────────────────────────────────────────────── */
const LandingPage = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const heroRef = useRef(null);

  /* Sticky nav shadow */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Active section highlight */
  useEffect(() => {
    const sections = ['home', 'services', 'why-us', 'about', 'contact'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { threshold: 0.4 }
    );
    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'services', label: 'Services' },
    { id: 'why-us', label: 'Why Us' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div className="lp-root">
      {/* ── NAVBAR ── */}
      <header className={`lp-nav${scrolled ? ' lp-nav--scrolled' : ''}`}>
        <div className="lp-nav__inner">
          <div className="lp-nav__brand" onClick={() => scrollTo('home')}>
            <span className="lp-nav__logo">🔩</span>
            <span className="lp-nav__name">
              Theekshana<strong>Motors</strong>
            </span>
          </div>

          <nav className={`lp-nav__links${menuOpen ? ' lp-nav__links--open' : ''}`}>
            {navLinks.map((l) => (
              <button
                key={l.id}
                className={`lp-nav__link${activeSection === l.id ? ' lp-nav__link--active' : ''}`}
                onClick={() => scrollTo(l.id)}
              >
                {l.label}
              </button>
            ))}
          </nav>

          <div className="lp-nav__cta">
            <Link to="/login" className="lp-btn lp-btn--outline">Log In</Link>
            <Link to="/signup" className="lp-btn lp-btn--primary">Book Now</Link>
          </div>

          <button className="lp-nav__burger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            <span /><span /><span />
          </button>
        </div>
      </header>

      {/* ── HERO ── */}
      <section id="home" className="lp-hero" ref={heroRef}>
        <div className="lp-hero__overlay" />
        <div className="lp-hero__content">
          <span className="lp-hero__tag">🏅 Trusted Auto Care Since 2009</span>
          <h1 className="lp-hero__headline">
            Your Vehicle Deserves<br />
            <span className="lp-hero__accent">Expert Care.</span>
          </h1>
          <p className="lp-hero__sub">
            Theekshana Motors is your full-service automotive partner — from quick running
            repairs to full collision restoration, all tracked digitally in real time.
          </p>
          <div className="lp-hero__actions">
            <Link to="/signup" className="lp-btn lp-btn--primary lp-btn--lg">
              Book an Appointment →
            </Link>
            <button className="lp-btn lp-btn--ghost lp-btn--lg" onClick={() => scrollTo('services')}>
              Our Services
            </button>
          </div>
        </div>

        {/* Floating info card */}
        <div className="lp-hero__card">
          <div className="lp-hero__card-item">
            <span className="lp-hero__card-icon">📍</span>
            <div>
              <strong>Theekshana Motors</strong>
              <p>Main Branch, Sri Lanka</p>
            </div>
          </div>
          <div className="lp-hero__card-divider" />
          <div className="lp-hero__card-item">
            <span className="lp-hero__card-icon">🕐</span>
            <div>
              <strong>Opening Hours</strong>
              <p>Mon–Fri: 8am – 6pm · Sat: 8am – 2pm</p>
            </div>
          </div>
        </div>

        <div className="lp-hero__scroll-hint">
          <span>Scroll Down</span>
          <div className="lp-hero__arrow" />
        </div>
      </section>

      {/* ── STATS BAR ── */}
      <section className="lp-stats">
        <div className="lp-stats__inner">
          {STATS.map((s) => (
            <div key={s.label} className="lp-stats__item">
              <span className="lp-stats__value">{s.value}</span>
              <span className="lp-stats__label">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── SERVICES ── */}
      <section id="services" className="lp-section lp-services">
        <div className="lp-container">
          <div className="lp-section__header">
            <span className="lp-section__tag">What We Do</span>
            <h2 className="lp-section__title">Our Services</h2>
            <p className="lp-section__sub">
              From routine maintenance to complex repairs — every job handled with precision.
            </p>
          </div>
          <div className="lp-services__grid">
            {SERVICES.map((s) => (
              <div key={s.title} className="lp-service-card">
                <div className="lp-service-card__icon">{s.icon}</div>
                <h3 className="lp-service-card__title">{s.title}</h3>
                <p className="lp-service-card__desc">{s.desc}</p>
                <Link to="/signup" className="lp-service-card__link">
                  Book Now →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHY US ── */}
      <section id="why-us" className="lp-section lp-why">
        <div className="lp-container">
          <div className="lp-section__header">
            <span className="lp-section__tag">Our Promise</span>
            <h2 className="lp-section__title">Why Choose Us?</h2>
          </div>
          <div className="lp-why__grid">
            {WHY_US.map((w) => (
              <div key={w.title} className="lp-why-card">
                <div className="lp-why-card__icon">{w.icon}</div>
                <h3 className="lp-why-card__title">{w.title}</h3>
                <p className="lp-why-card__desc">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section id="about" className="lp-section lp-about">
        <div className="lp-container lp-about__inner">
          <div className="lp-about__visual">
            <div className="lp-about__badge-ring">
              <div className="lp-about__badge-inner">
                <span className="lp-about__badge-icon">🚗</span>
                <span className="lp-about__badge-text">15+ Years</span>
                <span className="lp-about__badge-sub">of Excellence</span>
              </div>
            </div>
            <div className="lp-about__stats-mini">
              <div className="lp-about__mini-item"><strong>500+</strong><span>Happy Clients</span></div>
              <div className="lp-about__mini-item"><strong>50+</strong><span>Experts</span></div>
            </div>
          </div>
          <div className="lp-about__text">
            <span className="lp-section__tag">About Us</span>
            <h2 className="lp-section__title">Theekshana Motors</h2>
            <p>
              Theekshana Motors is a full-service automobile maintenance centre equipped with
              state-of-the-art computerised diagnostic tools. Our team of over 50 professionally
              qualified technicians handles every vehicle with precision and care.
            </p>
            <p>
              We cater to all makes and models — Japanese, European, American, Korean —
              offering servicing, detailing, running repairs, electrical, and full collision
              restoration. Every job uses genuine OEM parts, and every service is tracked
              digitally so customers always stay informed.
            </p>
            <p><strong>Our aim is your complete satisfaction.</strong></p>
            <div className="lp-about__cta-row">
              <Link to="/signup" className="lp-btn lp-btn--primary">Get Started</Link>
              <Link to="/login" className="lp-btn lp-btn--outline">Track My Vehicle</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <Testimonials />

      {/* ── CONTACT ── */}
      <section id="contact" className="lp-section lp-contact">
        <div className="lp-container">
          <div className="lp-section__header">
            <span className="lp-section__tag">Get In Touch</span>
            <h2 className="lp-section__title">Contact Us</h2>
          </div>
          <div className="lp-contact__grid">
            <div className="lp-contact__info">
              <div className="lp-contact__block">
                <span className="lp-contact__icon">📍</span>
                <div>
                  <strong>Head Office</strong>
                  <p>Main Street, Sri Lanka</p>
                </div>
              </div>
              <div className="lp-contact__block">
                <span className="lp-contact__icon">📞</span>
                <div>
                  <strong>Phone</strong>
                  <p>+94 11 234 5678</p>
                </div>
              </div>
              <div className="lp-contact__block">
                <span className="lp-contact__icon">✉️</span>
                <div>
                  <strong>Email</strong>
                  <p>info@theekshanamotors.lk</p>
                </div>
              </div>
              <div className="lp-contact__hours">
                <strong>Opening Hours</strong>
                <table>
                  <tbody>
                    <tr><td>Monday – Friday</td><td>8:00 am – 6:00 pm</td></tr>
                    <tr><td>Saturday</td><td>8:00 am – 2:00 pm</td></tr>
                    <tr><td>Sunday</td><td>Closed</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lp-contact__cta-panel">
              <h3>Ready to book your next service?</h3>
              <p>Create a free account to book appointments, track your vehicle's service history, and receive real-time updates.</p>
              <Link to="/signup" className="lp-btn lp-btn--primary lp-btn--lg" style={{ width: '100%', textAlign: 'center' }}>
                Create Free Account →
              </Link>
              <div className="lp-contact__divider"><span>Already have an account?</span></div>
              <Link to="/login" className="lp-btn lp-btn--outline lp-btn--lg" style={{ width: '100%', textAlign: 'center' }}>
                Log In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer__inner">
          <div className="lp-footer__brand">
            <span className="lp-nav__logo">🔩</span>
            <span className="lp-nav__name">Theekshana<strong>Motors</strong></span>
          </div>
          <div className="lp-footer__links">
            {navLinks.map((l) => (
              <button key={l.id} className="lp-footer__link" onClick={() => scrollTo(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="lp-footer__copy">© {new Date().getFullYear()} Theekshana Motors. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
