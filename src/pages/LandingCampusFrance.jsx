import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AlertCircle, ArrowRight, CheckCircle, ChevronDown, Loader, Send } from 'lucide-react';
import { apiSubmitLandingLead } from '../api/auth';
import useAdvancedScroll from '../hooks/useAdvancedScroll';

const NIVEAUX = ['Secondaire', 'Bachelier', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Doctorat', 'Autre'];
const TENTATIVES = ['1', '2', '3', '4 ou plus'];
const AVANCEMENTS = [
  { value: 'procedure_non_commencee', label: 'Procédure non commencée' },
  { value: 'compte_cree', label: 'Compte créé' },
  { value: 'dossier_en_preparation', label: 'Dossier en préparation' },
  { value: 'dossier_soumis', label: 'Dossier soumis' },
];
const PROJETS = [
  { value: 'oui', label: 'Oui, mon projet est confirmé' },
  { value: 'en_reflexion', label: 'Je suis encore en réflexion' },
];
const DISPONIBILITES = [
  { value: 'immediatement', label: 'Immédiatement' },
  { value: 'dans_quelques_heures', label: 'Dans quelques heures' },
  { value: 'demain', label: 'Demain' },
];
const OUI_NON = [
  { value: 'oui', label: 'Oui' },
  { value: 'non', label: 'Non' },
];
const ANAQ_OPTIONS = [
  { value: 'oui', label: 'Oui, il est accrédité' },
  { value: 'non', label: 'Non' },
  { value: 'je_ne_sais_pas', label: 'Je ne sais pas' },
];

const FORM_VERSION = 'landing-campus-france-v1';
const PRIVACY_VERSION = 'politique-confidentialite-v1';

const INITIAL_FORM = {
  nom_complet: '',
  whatsapp: '',
  email: '',
  niveau_etudes: '',
  diplome: '',
  annee_obtention: '',
  tentatives_bac: '',
  etablissement: '',
  etablissement_prive: '',
  anaq_sup: '',
  avancement_campus_france: '',
  projet_confirme: '',
  disponibilite: '',
  site_web: '',
  consent_email: false,
  consent_sms: false,
  consent_whatsapp: false,
};

const pains = [
  {
    title: 'Un dossier refusé pour un détail',
    desc: 'Pièce manquante, chronologie mal comprise, projet d’études incohérent : une erreur simple peut coûter une année entière.',
  },
  {
    title: 'Des délais qui ne pardonnent pas',
    desc: 'Études en France, Campus France, consulat : chaque phase a ses fenêtres. Les rater, c’est souvent repartir pour un an.',
  },
  {
    title: 'Le choix des formations, un vrai piège',
    desc: 'Trois vœux mal alignés avec votre parcours ou votre budget peuvent suffire à bloquer toutes vos candidatures.',
  },
  {
    title: 'Tout seul, sans retour critique',
    desc: 'Entre les tutoriels contradictoires et les conseils d’entourage, difficile de savoir ce qui compte vraiment pour votre profil.',
  },
];

const benefits = [
  {
    title: 'Une stratégie sur mesure',
    desc: 'Filières et villes choisies selon votre parcours réel, votre budget et vos chances d’admission — pas au hasard.',
  },
  {
    title: 'Un dossier vérifié à la loupe',
    desc: 'Chaque pièce, chaque rédaction et chaque date limite est contrôlée avant que votre dossier ne parte.',
  },
  {
    title: 'Un calendrier maîtrisé',
    desc: 'Vous savez toujours quoi faire, quand et pourquoi. Plus de mauvaise surprise sur les échéances.',
  },
  {
    title: 'Un conseiller qui répond',
    desc: 'Un interlocuteur dédié qui connaît votre dossier, joignable sur WhatsApp tout au long de la procédure.',
  },
  {
    title: 'Le visa préparé en confiance',
    desc: 'Dossier consulaire, justificatifs et entretien : vous arrivez préparé, avec les bons réflexes.',
  },
  {
    title: 'Un départ serein',
    desc: 'Logement, assurance, premiers réflexes en France : on vous accompagne jusqu’à votre installation.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Vous remplissez le formulaire',
    desc: '2 minutes pour décrire votre situation, votre niveau et votre avancement Campus France.',
  },
  {
    num: '02',
    title: 'Un conseiller étudie votre profil',
    desc: 'Nous analysons votre parcours et vous recontactons au moment que vous avez choisi.',
  },
  {
    num: '03',
    title: 'Vous recevez un plan d’action clair',
    desc: 'Les formations réalistes, les délais à tenir et les prochaines étapes — sans jargon.',
  },
];

const faq = [
  {
    q: 'Je n’ai pas encore le BAC, est-ce trop tôt ?',
    a: 'Au contraire : c’est le meilleur moment. Anticiper l’année du BAC permet de construire un dossier solide et de viser les bonnes formations dès l’ouverture des candidatures.',
  },
  {
    q: 'J’ai déjà commencé ma procédure Campus France, pouvez-vous reprendre en cours de route ?',
    a: 'Oui. Un conseiller fait le point sur votre dossier existant, corrige ce qui doit l’être et reprend les étapes restantes avec vous.',
  },
  {
    q: 'Combien coûte l’accompagnement ?',
    a: 'L’étape admission démarre à 39 900 FCFA, tout inclus. L’étape visa (49 900 FCFA) n’est due qu’une fois votre admission obtenue — vous ne payez jamais pour un résultat incertain.',
  },
  {
    q: 'Remplir ce formulaire m’engage-t-il à quelque chose ?',
    a: 'Non. Le diagnostic de votre profil est gratuit et sans engagement. Vous décidez ensuite, en toute connaissance de cause, si vous souhaitez être accompagné.',
  },
];

function scrollToForm() {
  document.getElementById('formulaire')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function LandingCampusFrance() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  useAdvancedScroll();

  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const tracking = useMemo(() => {
    const get = key => searchParams.get(key) || '';
    const utm_source = get('utm_source');
    const utm_medium = get('utm_medium');
    const utm_campaign = get('utm_campaign');
    return {
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content: get('utm_content'),
      utm_term: get('utm_term'),
      source: get('source') || utm_source || 'site_capadmis',
      medium: get('medium') || utm_medium || 'landing_page',
      campagne: get('campagne') || utm_campaign || 'landing_campus_france',
    };
  }, [searchParams]);

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiSubmitLandingLead({
        nom_complet: form.nom_complet,
        whatsapp: form.whatsapp,
        email: form.email,
        niveau_etudes: form.niveau_etudes,
        diplome: form.diplome,
        annee_obtention: form.annee_obtention,
        tentatives_bac: form.tentatives_bac,
        etablissement: form.etablissement,
        etablissement_prive: form.etablissement_prive,
        anaq_sup: form.anaq_sup,
        avancement_campus_france: form.avancement_campus_france,
        projet_confirme: form.projet_confirme,
        disponibilite: form.disponibilite,
        consent_email: form.consent_email,
        consent_sms: form.consent_sms,
        consent_whatsapp: form.consent_whatsapp,
        privacy_version: PRIVACY_VERSION,
        form_version: FORM_VERSION,
        site_web: form.site_web,
        ...tracking,
      });
      navigate('/merci', { state: { prenom: form.nom_complet.trim().split(' ')[0] } });
    } catch (err) {
      setError(err.message || 'Une erreur est survenue. Veuillez réessayer.');
      setLoading(false);
    }
  };

  return (
    <main className="lp">
      <Helmet>
        <title>Étudier en France via Campus France — Diagnostic gratuit | CapAdmis</title>
        <meta name="description" content="Diagnostic gratuit de votre profil : orientation, candidatures, procédure Campus France et visa étudiant. CapAdmis vous accompagne jusqu'à votre départ pour la France." />
        <link rel="canonical" href="https://capadmis.com/campus-france" />
      </Helmet>

      {/* ── HERO ── */}
      <section className="lp-hero">
        <div className="container lp-hero__grid">
          <div className="lp-hero__copy">
            <p className="lp-overline">Campus France — accompagnement d'étudiants africains</p>
            <h1>Votre place dans une université française se joue <em>maintenant</em></h1>
            <p className="lp-hero__lead">
              Chaque année, des étudiants au dossier solide échouent pour une pièce manquante,
              un vœu mal choisi ou un délai raté. Faites évaluer votre profil par un conseiller
              et repartez avec un plan d'action clair — gratuitement.
            </p>
            <ul className="lp-hero__points">
              <li>Analyse de votre parcours par un conseiller — sous 24 h</li>
              <li>Stratégie de candidatures adaptée à votre profil</li>
              <li>Accompagnement 100 % digital, du diagnostic au visa</li>
            </ul>
            <div className="lp-hero__cta">
              <button type="button" className="lp-btn lp-btn--gold lp-btn--lg" onClick={scrollToForm}>
                Recevoir mon diagnostic gratuit <ArrowRight size={19} />
              </button>
              <span className="lp-hero__cta-note">2 minutes · sans engagement</span>
            </div>
          </div>
          <figure className="lp-hero__visual">
            <img
              src="https://unsplash.com/photos/nsHO6mtOsc4/download?force=true&w=900&q=80"
              alt="Université de la Sorbonne à Paris"
              loading="eager"
            />
            <figcaption>Paris — la Sorbonne · votre prochain campus ?</figcaption>
          </figure>
        </div>
      </section>

      {/* ── BANDEAU ── */}
      <section className="lp-strip">
        <div className="container lp-strip__row">
          <div className="lp-strip__item"><strong>100 %</strong> digital, zéro déplacement</div>
          <div className="lp-strip__item"><strong>39 900 FCFA</strong> pour lancer l'admission</div>
          <div className="lp-strip__item"><strong>24 h</strong> pour un premier retour</div>
          <div className="lp-strip__item"><strong>6 étapes</strong> cadrées, du profil au visa</div>
        </div>
      </section>

      {/* ── PROBLÈME ── */}
      <section className="lp-section lp-pains">
        <div className="container lp-pains__grid">
          <div className="lp-pains__intro" data-reveal>
            <p className="lp-overline lp-overline--dark">La réalité de la procédure</p>
            <h2>Seul face à Campus France, le moindre détail peut tout faire basculer.</h2>
            <p>
              La procédure semble simple sur le papier. En pratique, c'est un parcours semé
              d'embûches où les meilleurs dossiers ne sont pas toujours ceux qui passent.
            </p>
            <button type="button" className="lp-btn lp-btn--outline" onClick={scrollToForm}>
              Faire valider mon profil <ArrowRight size={17} />
            </button>
          </div>
          <div className="lp-pains__list">
            {pains.map((pain, i) => (
              <div key={pain.title} className="lp-pain-row" data-reveal data-reveal-delay={i * 80}>
                <span className="lp-pain-row__num">0{i + 1}</span>
                <div>
                  <h3>{pain.title}</h3>
                  <p>{pain.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SOLUTION ── */}
      <section className="lp-section lp-benefits">
        <div className="container">
          <div className="lp-splithead" data-reveal>
            <p className="lp-overline lp-overline--dark">Ce que CapAdmis change pour vous</p>
            <h2>Un expert dans votre camp, du premier vœu au tampon dans le passeport.</h2>
            <p>
              Vous ne payez pas pour des informations — vous payez pour une méthode,
              des vérifications et quelqu'un qui répond quand ça coince.
            </p>
          </div>
          <div className="lp-benefits__grid">
            {benefits.map((b, i) => (
              <div key={b.title} className="lp-benefit-row" data-reveal data-reveal-delay={i * 60}>
                <CheckCircle size={18} className="lp-benefit-row__check" />
                <div>
                  <h3>{b.title}</h3>
                  <p>{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MÉTHODE ── */}
      <section className="lp-section lp-steps">
        <div className="container--narrow">
          <div className="lp-splithead" data-reveal>
            <p className="lp-overline lp-overline--dark">Comment ça se passe</p>
            <h2>Trois étapes entre vous et votre plan d'action.</h2>
          </div>
          <div className="lp-steps__list">
            {steps.map((s, i) => (
              <div key={s.num} className="lp-step" data-reveal data-reveal-delay={i * 100}>
                <span className="lp-step__num">{s.num}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="lp-steps__cta" data-reveal>
            <button type="button" className="lp-btn lp-btn--primary" onClick={scrollToForm}>
              Commencer l'étape 1 <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {/* ── RÉASSURANCE ── */}
      <section className="lp-reassure">
        <div className="container lp-reassure__grid">
          <figure className="lp-reassure__visual" data-reveal>
            <img
              src="https://images.unsplash.com/photo-1523240795612-9770540121d8?auto=format&fit=crop&w=800&q=80"
              alt="Étudiants internationaux sur un campus"
              loading="lazy"
            />
          </figure>
          <div data-reveal>
            <p className="lp-overline">Accessible à tous les profils</p>
            <h2>Bachelier, étudiant ou déjà diplômé : il existe une stratégie pour votre cas.</h2>
            <p>
              Première tentative ou réorientation après un échec, baccalauréat frais ou reprise
              d'études, dossier déjà soumis ou simple idée : notre diagnostic identifie vos forces,
              vos points de vigilance et le meilleur moment pour frapper.
            </p>
            <ul className="lp-reassure__list">
              <li>Vous choisissez quand être rappelé : maintenant, ce soir ou demain</li>
              <li>L'étape visa n'est facturée qu'après obtention de votre admission</li>
              <li>Tout se fait à distance, sur WhatsApp et dans votre espace en ligne</li>
            </ul>
            <div className="lp-reassure__price">
              <div>
                <span>Admission, à partir de</span>
                <strong>39 900 <small>FCFA</small></strong>
              </div>
              <div>
                <span>Visa, après admission</span>
                <strong>49 900 <small>FCFA</small></strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FORMULAIRE ── */}
      <section className="lp-form-section" id="formulaire">
        <div className="container">
          <div className="lp-form-head" data-reveal>
            <p className="lp-overline">Votre plan commence ici</p>
            <h2>La prochaine rentrée en France peut être la vôtre.</h2>
            <p>Un formulaire de 2 minutes aujourd'hui, un plan d'action clair cette semaine.</p>
          </div>
          <div className="lp-form-card" data-reveal>
            <form onSubmit={handleSubmit} className="lp-form">
              <div className="form-group">
                <label className="form-label">Nom complet *</label>
                <input required className="form-input" value={form.nom_complet} onChange={e => set('nom_complet', e.target.value)} placeholder="Prénom et nom" autoComplete="name" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Numéro WhatsApp *</label>
                  <input required type="tel" className="form-input" value={form.whatsapp} onChange={e => set('whatsapp', e.target.value)} placeholder="+221 77 000 00 00" autoComplete="tel" />
                </div>
                <div className="form-group">
                  <label className="form-label">Adresse e-mail *</label>
                  <input required type="email" className="form-input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="votre@email.com" autoComplete="email" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Niveau d’études actuel</label>
                  <select className="form-select" value={form.niveau_etudes} onChange={e => set('niveau_etudes', e.target.value)}>
                    <option value="">Sélectionner</option>
                    {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Diplôme obtenu ou préparé</label>
                  <input className="form-input" value={form.diplome} onChange={e => set('diplome', e.target.value)} placeholder="Ex : Bac S2, Licence 3…" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Année d’obtention du diplôme</label>
                  <input className="form-input" inputMode="numeric" maxLength={4} value={form.annee_obtention} onChange={e => set('annee_obtention', e.target.value.replace(/\D/g, ''))} placeholder="Ex : 2024" />
                </div>
                <div className="form-group">
                  <label className="form-label">Nombre de tentatives au BAC</label>
                  <select className="form-select" value={form.tentatives_bac} onChange={e => set('tentatives_bac', e.target.value)}>
                    <option value="">Sélectionner</option>
                    {TENTATIVES.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Établissement fréquenté</label>
                  <input className="form-input" value={form.etablissement} onChange={e => set('etablissement', e.target.value)} placeholder="Nom de votre école / université" />
                </div>
                <div className="form-group">
                  <label className="form-label">Établissement privé ?</label>
                  <select className="form-select" value={form.etablissement_prive} onChange={e => set('etablissement_prive', e.target.value)}>
                    <option value="">Sélectionner</option>
                    {OUI_NON.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Votre établissement est-il accrédité ANAQ-Sup ?</label>
                <select className="form-select" value={form.anaq_sup} onChange={e => set('anaq_sup', e.target.value)}>
                  <option value="">Sélectionner</option>
                  {ANAQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Où en êtes-vous dans la procédure Campus France ?</label>
                <select className="form-select" value={form.avancement_campus_france} onChange={e => set('avancement_campus_france', e.target.value)}>
                  <option value="">Sélectionner</option>
                  {AVANCEMENTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Votre projet d’études en France est-il confirmé ?</label>
                  <select className="form-select" value={form.projet_confirme} onChange={e => set('projet_confirme', e.target.value)}>
                    <option value="">Sélectionner</option>
                    {PROJETS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quand pouvons-nous vous contacter ?</label>
                  <select className="form-select" value={form.disponibilite} onChange={e => set('disponibilite', e.target.value)}>
                    <option value="">Sélectionner</option>
                    {DISPONIBILITES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>

              <input
                type="text" name="site_web" tabIndex={-1} autoComplete="off"
                className="lp-honeypot" aria-hidden="true"
                value={form.site_web} onChange={e => set('site_web', e.target.value)}
              />

              <fieldset className="lp-consents">
                <legend>Communications d’information (facultatif)</legend>
                <label className="lp-consent">
                  <input type="checkbox" checked={form.consent_email} onChange={e => set('consent_email', e.target.checked)} />
                  <span>J'accepte de recevoir des e-mails d'information de CapAdmis concernant les études en France et la procédure Campus France.</span>
                </label>
                <label className="lp-consent">
                  <input type="checkbox" checked={form.consent_sms} onChange={e => set('consent_sms', e.target.checked)} />
                  <span>J'accepte de recevoir des SMS d'information de CapAdmis concernant les études en France et la procédure Campus France.</span>
                </label>
                <label className="lp-consent">
                  <input type="checkbox" checked={form.consent_whatsapp} onChange={e => set('consent_whatsapp', e.target.checked)} />
                  <span>J'accepte de recevoir des messages WhatsApp d'information de CapAdmis concernant les études en France et la procédure Campus France.</span>
                </label>
                <p className="lp-consents__note">Ces choix sont facultatifs et n’affectent pas l’envoi de votre demande. Vous pouvez retirer votre consentement à tout moment.</p>
              </fieldset>

              <p className="lp-privacy">
                Les informations saisies sont utilisées par CapAdmis pour traiter votre demande, étudier votre
                profil et vous recontacter au sujet de votre projet d’études en France. Elles ne sont pas vendues
                à des tiers. Vous disposez de droits d’accès, de rectification et d’opposition ; pour les exercer
                ou toute question sur vos données, contactez-nous via notre{' '}
                <Link to="/contact">page contact</Link>. Consultez la{' '}
                <Link to="/confidentialite">politique de confidentialité complète</Link>.
              </p>

              {error && (
                <div className="form-error" role="alert">
                  <AlertCircle size={18} /> {error}
                </div>
              )}

              <button type="submit" className="form-submit lp-submit" disabled={loading}>
                {loading ? <Loader size={16} className="auth-spinner" /> : <Send size={16} />}
                {loading ? 'Envoi en cours…' : 'Recevoir mon diagnostic gratuit'}
              </button>
              <p className="lp-form__foot">Réponse d'un conseiller sous 24 h · Aucune information partagée à des tiers</p>
            </form>
          </div>
        </div>
      </section>
      {/* ── FAQ ── */}
      <section className="lp-section lp-faq">
        <div className="container--narrow">
          <div className="lp-splithead" data-reveal>
            <p className="lp-overline lp-overline--dark">Questions fréquentes</p>
            <h2>Ce que les candidats nous demandent avant de se lancer.</h2>
          </div>
          <div className="lp-faq__list">
            {faq.map((item, i) => (
              <div key={item.q} className={`lp-faq__item${openFaq === i ? ' lp-faq__item--open' : ''}`}>
                <button type="button" className="lp-faq__q" onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                  {item.q}
                  <ChevronDown size={18} />
                </button>
                <div className="lp-faq__a"><p>{item.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
