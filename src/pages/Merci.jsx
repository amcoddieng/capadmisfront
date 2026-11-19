import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowRight, CheckCircle, MessageCircle } from 'lucide-react';

export default function Merci() {
  const location = useLocation();
  const prenom = location.state?.prenom;

  useEffect(() => {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead');
    }
  }, []);

  return (
    <main className="merci-page">
      <Helmet>
        <title>Demande bien reçue — CapAdmis</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <section className="merci-hero">
        <div className="container--tight merci-hero__content">
          <span className="merci-hero__icon"><CheckCircle size={56} /></span>
          <h1>Merci{prenom ? ` ${prenom}` : ''}, votre demande est bien reçue</h1>
          <p>
            L'équipe CapAdmis va étudier votre profil et pourra vous contacter selon la disponibilité
            que vous avez indiquée pour échanger sur votre projet d'études en France.
          </p>
          <p className="merci-hero__note">
            Cette confirmation atteste de la bonne réception de votre demande ; elle ne constitue pas
            une validation définitive de votre éligibilité.
          </p>
          <div className="merci-hero__actions">
            <Link to="/" className="btn btn--cta-primary">Retour à l'accueil <ArrowRight size={18} /></Link>
            <a
              href="https://wa.me/221763171786"
              target="_blank"
              rel="noreferrer"
              className="btn btn--cta-secondary"
            >
              <MessageCircle size={18} /> Nous écrire sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
