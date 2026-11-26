import { useState, useEffect, useCallback, useRef } from 'react';
import { X, Loader, AlertCircle, Send, Pencil, Eye, User, FolderOpen, CheckCircle, Upload, MessageSquare, Mail, MapPin, Phone, Globe, BookOpen, FileText, Calendar, Shield, Award, School, Trash2, Plus, Download, ArrowLeft, CreditCard } from 'lucide-react';
import {
  apiGetInfosDossier, apiListPiecesJointes, apiGetPieceJointeUrl, apiTelechargerPiecesJointesZip, apiUpdateDossierStatus,
  apiAddPieceJointe, apiUpdatePieceJointeStatus, apiDeletePieceJointe, apiPutInfosDossier,
  apiListDossiersUniversite, apiListDossiersUniversiteByDossier, apiCreateDossierUniversite, apiUpdateDossierUniversite, apiDeleteDossierUniversite,
  apiGetDossierChecklist, apiUpdateDossierChecklist,
  apiGetPaiementCampusFrance, apiGetRecuCampusFranceUrl, apiUploadRecuCampusFrance,
  apiUploadLettreMotivationUniversite, apiUploadCvUniversite, apiGetLettreMotivationUniversiteUrl, apiGetCvUniversiteUrl,
} from '../api/auth';
import { useMessageModal } from '../context/MessageModalContext';

const DOSSIER_STATUS_OPTIONS = ['non_demarre','EN_COURS_D_ETUDE','VALIDE','CHANGEMENT_A_APPORTER','DOCUMENT_MANQUANT'];
const STATUS_ADM_OPTIONS  = ['NON_OUVERT','TRAITEMENT_EN_COURS','PAIEMENT_AUTORISE','ENTRETIEN_A_FAIRE','VALIDE','REJETE'];
const STATUS_VISA_OPTIONS = ['DEMANDE_VISA_EN_COURS','DEMANDE_VISA_VALIDE','DEMANDE_VISA_INVALIDE'];

const CHECKLIST_PHASES = [
  {
    title: 'Étape 1 — Constitution et dépôt du dossier',
    items: [
      ['verifier_documents', 'Vérifier les documents insérés sur CapAdmis'],
      ['creer_adresse_mail', "créer l'adresse mail pour l'étudiant"],
      ['creer_dossier_etudes_en_france', 'Créer le dossier sur la plateforme « Études en France ».'],
      ['remplir_informations_personnelles', 'Remplir les informations personnelles.'],
      ['faire_choix_formations', 'Faire les choix de formations sur la plateforme Études en France.'],
      ['rediger_motivations', 'Rédiger les motivations.'],
      ['verifier_entierement_dossier', 'Vérifier entièrement le dossier'],
      ['soumettre_dossier', 'Soumettre le dossier.'],
      ['paiement_frais', 'Paiement des frais par l’étudiant (après autorisation).'],
      ['choisir_date_entretien', "Choisir une date d'entretien."],
      ['coaching_preparation_entretien', 'Coaching de préparation pour l’entretion'],
    ],
  },
  {
    title: "Étape 2 — Après l'admission",
    items: [
      ['valider_choix_definitif', 'Valider le choix définitif sur la plateforme Études en France.'],
      ['telecharger_accord_inscription', "Télécharger l'accord préalable d'inscription, puis le transmettre à l'élève."],
      ['remplir_formulaire_visa', 'Remplir le formulaire de demande de visa sur www.francevisas.gouv.fr.'],
      ['rassembler_documents', 'Rassembler les documents (AVI + Hébergement).'],
      ['prendre_rendez_depot', 'Prendre un Rendez depot'],
      ['recevoir_mail_fin_procedure', 'Recevoir le mail de fin de procédure.'],
      ['deposer_dossier_visa', 'Déposer le dossier de visa.'],
    ],
  },
];

const CHECKLIST_ITEMS = CHECKLIST_PHASES.flatMap(phase => phase.items);

const SECTION_CARD_STYLE = { background:'#fff', borderRadius:'.875rem', boxShadow:'0 1px 2px rgba(15,23,42,.05), 0 8px 20px rgba(15,23,42,.04)', border:'1px solid #eef2f7', overflow:'hidden' };
const SECTION_CARD_HEADER = { padding:'.9rem 1.25rem', borderBottom:'1px solid #eef2f7', background:'#fbfaf7', display:'flex', alignItems:'center', gap:'.6rem', fontWeight:700, fontSize:'.9rem', color:'#1e293b' };
const SECTION_CARD_ICON = { width:28, height:28, borderRadius:'.5rem', background:'#f5f0e4', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 };
const SECTION_CARD_BODY = { padding:'1.25rem' };

function SectionCard({ icon: Icon, title, children, action }) {
  return (
    <section style={SECTION_CARD_STYLE}>
      <div style={SECTION_CARD_HEADER}>
        {Icon && <span style={SECTION_CARD_ICON}><Icon size={14} color="#0c1c3f"/></span>}
        <span style={{flex:1}}>{title}</span>
        {action}
      </div>
      <div style={SECTION_CARD_BODY}>{children}</div>
    </section>
  );
}

const STATUS_LABELS = {
  non_demarre:'Non démarré', EN_COURS_D_ETUDE:'En cours d\'étude', VALIDE:'Validé',
  INVALIDE:'Invalide', EN_ATTENTE:'En attente', CHANGEMENT_A_APPORTER:'Changement requis',
  DOCUMENT_MANQUANT:'Document manquant',
  NON_OUVERT:'Non ouvert', TRAITEMENT_EN_COURS:'Traitement en cours', PAIEMENT_AUTORISE:'Paiement autorisé', ENTRETIEN_A_FAIRE:'Entretien à faire', REJETE:'Rejeté',
  DEMANDE_VISA_EN_COURS:'Visa en cours', DEMANDE_VISA_VALIDE:'Visa validé', DEMANDE_VISA_INVALIDE:'Visa invalidé',
};

function StatusBadge({ value, size = 'sm' }) {
  if (!value) return <span style={{ color:'#94a3b8' }}>—</span>;
  const green=['VALIDE','DEMANDE_VISA_VALIDE'];
  const red=['INVALIDE','REJETE','DEMANDE_VISA_INVALIDE'];
  const orange=['EN_ATTENTE','CHANGEMENT_A_APPORTER','DOCUMENT_MANQUANT','PAIEMENT_AUTORISE','ENTRETIEN_A_FAIRE'];
  const grey=['non_demarre','NON_OUVERT'];
  const c = green.includes(value)?'green':red.includes(value)?'red':orange.includes(value)?'orange':grey.includes(value)?'grey':'blue';
  const colors = {
    green: { bg: '#dcfce7', text: '#166534', border: '#bbf7d0' },
    red:   { bg: '#fee2e2', text: '#991b1b', border: '#fecaca' },
    orange:{ bg: '#ffedd5', text: '#9a3412', border: '#fed7aa' },
    blue:  { bg: '#f5f0e4', text: '#0c1c3f', border: '#efe3cb' },
    grey:  { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' },
  };
  const style = colors[c];
  const padding = size === 'lg' ? '.5rem 1rem' : '.2rem .55rem';
  const fontSize = size === 'lg' ? '.85rem' : '.75rem';
  return (
    <span style={{
      background: style.bg, color: style.text, border: `1px solid ${style.border}`,
      padding, borderRadius: '999px', fontSize, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '.3rem',
    }}>
      <span style={{width:6,height:6,borderRadius:'50%',background:style.text,display:'inline-block'}}></span>
      {STATUS_LABELS[value]||value}
    </span>
  );
}

/* ── Modal changer statut ── */
function ModalChangerStatut({ token, dossier, isAdmin, isAdmission, isVisa, mode, onClose, onSuccess }) {
  const [status, setStatus] = useState(DOSSIER_STATUS_OPTIONS.includes(dossier.status) ? dossier.status : DOSSIER_STATUS_OPTIONS[0]);
  const [statusAdmission, setStatusAdmission] = useState(dossier.status_admission || STATUS_ADM_OPTIONS[0]);
  const [statusVisa, setStatusVisa] = useState(dossier.status_visa || STATUS_VISA_OPTIONS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isConseiller = isAdmin || isAdmission || isVisa;
  const showStatus     = mode === 'status'     || (!mode && !isConseiller);
  const showAdmission  = mode === 'admission'  || (!mode && (isAdmin || isAdmission));
  const showVisa       = mode === 'visa'       || (!mode && (isAdmin || isVisa));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = {};
      if (showStatus) payload.status = status;
      if (showAdmission) {
        if (!statusAdmission) throw new Error('Sélectionnez un statut admission.');
        payload.status_admission = statusAdmission;
      }
      if (showVisa) {
        if (!statusVisa) throw new Error('Sélectionnez un statut visa.');
        payload.status_visa = statusVisa;
      }
      const updated = await apiUpdateDossierStatus(token, dossier.id, payload);
      onSuccess(updated);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  const titleByMode = {
    status:     'Statut CapAdmis',
    admission:  'Statut admission',
    visa:       'Statut visa',
  };
  const modalTitle = mode ? `${titleByMode[mode]} — ${dossier.code_dossier}` : `Changer le statut — ${dossier.code_dossier}`;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={ev => ev.stopPropagation()}>
        <div className="modal__header">
          <h3 className="modal__title">{modalTitle}</h3>
          <button className="modal__close" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal__body">
          {error && <div className="auth-error" style={{margin:'0 0 1rem'}}><AlertCircle size={15}/> {error}</div>}
          <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
            {showStatus && (
              <div className="form-group">
                <label className="form-label">Statut global</label>
                <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
                  {DOSSIER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </div>
            )}
            {showAdmission && (
              <div className="form-group">
                <label className="form-label">Statut admission</label>
                <select className="form-select" value={statusAdmission} onChange={e => setStatusAdmission(e.target.value)}>
                  {STATUS_ADM_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
                {statusAdmission === 'TRAITEMENT_EN_COURS' && (
                  <p style={{ margin: '.4rem 0 0', color: '#166534', fontSize: '.78rem' }}>
                    Le statut global sera automatiquement défini sur « Validé ».
                  </p>
                )}
              </div>
            )}
            {showVisa && (
              <div className="form-group">
                <label className="form-label">Statut visa</label>
                <select className="form-select" value={statusVisa} onChange={e => setStatusVisa(e.target.value)}>
                  {STATUS_VISA_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </div>
            )}
            <div className="modal__footer" style={{marginTop:0}}>
              <button type="button" className="form-back" onClick={onClose}>Annuler</button>
              <button type="submit" className="form-submit" disabled={saving}>
                {saving ? <Loader size={14} className="auth-spinner"/> : <CheckCircle size={14}/>}
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ── Modal dossier université ── */
const UNIV_STATUS_OPTIONS = [
  { value: 'en_attente', label: 'En attente' },
  { value: 'accepte', label: 'Accepté' },
  { value: 'refuse', label: 'Refusé' },
];

const AVIS_ETUDIANT_OPTIONS = [
  { value: 'CHOIX_VALIDES', label: 'Choix validés' },
  { value: 'CHOIX_A_REVOIR', label: 'Choix à revoir' },
];

const AVIS_ETUDIANT_COLORS = {
  CHOIX_VALIDES: { bg: '#dcfce7', text: '#166534', border: '#bbf7d0' },
  CHOIX_A_REVOIR: { bg: '#fee2e2', text: '#991b1b', border: '#fecaca' },
};

function ModalDossierUniversite({ token, codeDossier, initial, onClose, onSuccess }) {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    filiere: initial?.filiere || '',
    universite: initial?.universite || '',
    pays: initial?.pays || '',
    ville: initial?.ville || '',
    region: initial?.region || '',
    statut: initial?.statut || 'en_attente',
    message_universite: initial?.message_universite || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = { code_dossier: codeDossier, ...form };
      if (isEdit) {
        await apiUpdateDossierUniversite(token, initial.id, payload);
      } else {
        await apiCreateDossierUniversite(token, payload);
      }
      onSuccess();
      onClose();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={ev => ev.stopPropagation()}>
        <div className="modal__header">
          <h3 className="modal__title">{isEdit ? 'Modifier' : 'Ajouter'} un dossier université</h3>
          <button className="modal__close" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal__body">
          {error && <div className="auth-error" style={{margin:'0 0 1rem'}}><AlertCircle size={15}/> {error}</div>}
          <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:'.875rem'}}>
            <div className="form-group">
              <label className="form-label">Université</label>
              <input className="form-input" value={form.universite} onChange={e => handleChange('universite', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Filière</label>
              <input className="form-input" value={form.filiere} onChange={e => handleChange('filiere', e.target.value)} required />
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.875rem'}}>
              <div className="form-group">
                <label className="form-label">Pays</label>
                <input className="form-input" value={form.pays} onChange={e => handleChange('pays', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Ville</label>
                <input className="form-input" value={form.ville} onChange={e => handleChange('ville', e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Région</label>
              <input className="form-input" value={form.region} onChange={e => handleChange('region', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Statut</label>
              <select className="form-select" value={form.statut} onChange={e => handleChange('statut', e.target.value)}>
                {UNIV_STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Message de l'université</label>
              <textarea className="form-textarea" rows={3} value={form.message_universite} onChange={e => handleChange('message_universite', e.target.value)} placeholder="Réponse de l'université, bourse…"/>
            </div>
            <div className="modal__footer" style={{marginTop:0}}>
              <button type="button" className="form-back" onClick={onClose}>Annuler</button>
              <button type="submit" className="form-submit" disabled={saving}>
                {saving ? <Loader size={14} className="auth-spinner"/> : <CheckCircle size={14}/>}
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ── Modal prévisualisation pièce jointe ── */
function ModalPreviewPJ({ piece, url, onClose }) {
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(piece.nom || '');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal--preview" onClick={e => e.stopPropagation()}>
        <div className="modal__header">
          <h3 className="modal__title">{piece.nom || piece.type}</h3>
          <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="info-card__edit-btn" style={{ textDecoration: 'none' }}>
              <Download size={14} /> Télécharger
            </a>
            <button className="modal__close" onClick={onClose}><X size={18} /></button>
          </div>
        </div>
        <div className="modal__body pj-preview__body">
          {isImage
            ? <img src={url} alt={piece.nom || piece.type} className="pj-preview__img" />
            : <iframe src={url} className="pj-preview__iframe" title={piece.nom || piece.type} />}
        </div>
      </div>
    </div>
  );
}

/* ── Labels statuts pièces jointes ── */
const PJ_STATUS_OPTIONS = ['EN_COURS_DE_VERIFICATION','A_CHANGER','VALIDE'];
const PJ_STATUS_LABELS = {
  EN_COURS_DE_VERIFICATION:'En cours de vérification', A_CHANGER:'À changer', VALIDE:'Validé',
};

/* ── Types de pièces jointes (TypePieceJointe) ── */
const PJ_TYPES = [
  { value: 'PHOTO_PROFIL', label: 'Photo de profil' },
  { value: 'ATTESTATION', label: 'Attestation' },
  { value: 'ATTESTATION_ACCREDITATION', label: 'Attestation d\'accréditation' },
  { value: 'DIPLOME_BAC', label: 'Diplôme du Bac' },
  { value: 'RELEVE_NOTES_BAC', label: 'Relevé de notes du Bac' },
  { value: 'DIPLOME_LICENCE', label: 'Diplôme de Licence' },
  { value: 'DIPLOME_MASTER', label: 'Diplôme de Master' },
  { value: 'DIPLOME_DOCTORAT', label: 'Diplôme de Doctorat' },
  { value: 'PASSEPORT', label: 'Passeport' },
  { value: 'CARTE_IDENTITE', label: 'Carte d\'identité' },
  { value: 'BULLETIN_NOTES_LICENCE_1', label: 'Bulletin L1' },
  { value: 'BULLETIN_NOTES_LICENCE_2', label: 'Bulletin L2' },
  { value: 'BULLETIN_NOTES_LICENCE_3', label: 'Bulletin L3' },
  { value: 'BULLETIN_NOTES_MASTER_1', label: 'Bulletin M1' },
  { value: 'BULLETIN_NOTES_MASTER_2', label: 'Bulletin M2' },
  { value: 'BULLETIN_NOTES_DOCTORAT', label: 'Bulletin Doctorat' },
  { value: 'LETTRE_MOTIVATION', label: 'Lettre de motivation' },
  { value: 'CV', label: 'CV' },
  { value: 'BULLETIN_NOTES_SECONDE1', label: 'Bulletin Seconde SEMESTRE 1' },
  { value: 'BULLETIN_NOTES_SECONDE2', label: 'Bulletin Seconde SEMESTRE 2' },
  { value: 'BULLETIN_NOTES_PREMIERE1', label: 'Bulletin Première SEMESTRE 1' },
  { value: 'BULLETIN_NOTES_PREMIERE2', label: 'Bulletin Première SEMESTRE 2' },
  { value: 'BULLETIN_NOTES_TERMINALE1', label: 'Bulletin Terminale SEMESTRE 1' },
  { value: 'BULLETIN_NOTES_TERMINALE2', label: 'Bulletin Terminale SEMESTRE 2' },
  { value: 'BULLETIN_NOTES_BT1_S1', label: 'Bulletin BT1 SEMESTRE 1' },
  { value: 'BULLETIN_NOTES_BT1_S2', label: 'Bulletin BT1 SEMESTRE 2' },
  { value: 'BULLETIN_NOTES_BT2_S1', label: 'Bulletin BT2 SEMESTRE 1' },
  { value: 'BULLETIN_NOTES_BT2_S2', label: 'Bulletin BT2 SEMESTRE 2' },
  { value: 'BULLETIN_NOTES_BT3_S1', label: 'Bulletin BT3 SEMESTRE 1' },
  { value: 'BULLETIN_NOTES_BT3_S2', label: 'Bulletin BT3 SEMESTRE 2' },
  { value: 'AUTRE', label: 'Autre document' },
];

const NIVEAUX_LISTE    = ['Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Doctorat', 'BTS', 'DUT', 'Prépa', 'Autre'];
const PAYS_CIBLE_LISTE = ['France', 'Canada', 'Belgique', 'Suisse', 'Espagne', 'Allemagne', 'Royaume-Uni', 'Italie', 'Portugal', 'Maroc', 'Autre'];

/* ── Modal infos académiques ── */
function ModalInfosAcademiques({ token, codeDossier, infos, onClose, onSuccess }) {
  const [form, setForm] = useState({
    niveau_etude:     infos?.niveau_etude || '',
    pays_souhaite:    infos?.pays_souhaite || '',
    filieres:         infos?.filieres?.join(', ') || '',
    nombre_fois_bac:  infos?.nombre_fois_bac ?? 1,
    serie_bac:        infos?.serie_bac || '',
    formation_en_cours: infos?.formation_en_cours || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (f, v) => setForm(p => ({ ...p, [f]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const updated = await apiPutInfosDossier(token, codeDossier, {
        niveau_etude:     form.niveau_etude,
        pays_souhaite:    form.pays_souhaite,
        filieres:         form.filieres.split(',').map(s => s.trim()).filter(Boolean),
        nombre_fois_bac:  Number(form.nombre_fois_bac),
        serie_bac:        form.serie_bac,
        formation_en_cours: form.formation_en_cours,
      });
      onSuccess(updated);
      onClose();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={ev => ev.stopPropagation()}>
        <div className="modal__header">
          <h3 className="modal__title">Modifier les informations académiques</h3>
          <button className="modal__close" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal__body">
          {error && <div className="auth-error" style={{margin:'0 0 1rem'}}><AlertCircle size={15}/> {error}</div>}
          <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
            <div className="form-group">
              <label className="form-label">Niveau d'étude</label>
              <select className="form-select" value={form.niveau_etude} onChange={e => set('niveau_etude', e.target.value)} required>
                <option value="">Sélectionner</option>
                {NIVEAUX_LISTE.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Pays souhaité</label>
              <select className="form-select" value={form.pays_souhaite} onChange={e => set('pays_souhaite', e.target.value)} required>
                <option value="">Sélectionner</option>
                {PAYS_CIBLE_LISTE.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Filières souhaitées <span style={{ color: '#94a3b8', fontWeight: 400 }}>(séparées par des virgules)</span></label>
              <input className="form-input" value={form.filieres} onChange={e => set('filieres', e.target.value)} placeholder="Ex: Informatique, Génie logiciel" required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Série bac</label>
                <input className="form-input" value={form.serie_bac} onChange={e => set('serie_bac', e.target.value)} placeholder="Ex: S2, L, SMS" required />
              </div>
              <div className="form-group">
                <label className="form-label">Nombre de fois au bac</label>
                <input type="number" min={1} className="form-input" value={form.nombre_fois_bac} onChange={e => set('nombre_fois_bac', e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Formation en cours</label>
              <input className="form-input" value={form.formation_en_cours} onChange={e => set('formation_en_cours', e.target.value)} placeholder="Ex: Licence Informatique" required />
            </div>
            <div className="modal__footer" style={{marginTop:0}}>
              <button type="button" className="form-back" onClick={onClose}>Annuler</button>
              <button type="submit" className="form-submit" disabled={saving}>
                {saving ? <Loader size={14} className="auth-spinner"/> : <CheckCircle size={14}/>}
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ── Composant principal ── */
export default function DossierDetailConseiller({ token, personnel, dossier, onClose, onRefresh, onOpenChat, asPage }) {
  const { openMessageModal } = useMessageModal();
  const [infos, setInfos] = useState(null);
  const [pieces, setPieces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusModal, setStatusModal] = useState(false);
  const [statusMode, setStatusMode] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [updatingPj, setUpdatingPj] = useState(null);
  const [updatingInfos, setUpdatingInfos] = useState(false);
  const [uploadType, setUploadType] = useState('');
  const [dossiersUniv, setDossiersUniv] = useState([]);
  const [univModal, setUnivModal] = useState(null);
  const [savingUniv, setSavingUniv] = useState(false);
  const [deletingUniv, setDeletingUniv] = useState(null);
  const [uploadingUnivDocs, setUploadingUnivDocs] = useState({});
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(null);
  const [infosModal, setInfosModal] = useState(false);
  const [deletingPj, setDeletingPj] = useState(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [checklist, setChecklist] = useState(null);
  const [updatingChecklist, setUpdatingChecklist] = useState(null);
  const [paiementCampusFrance, setPaiementCampusFrance] = useState(null);
  const [montantCampusFrance, setMontantCampusFrance] = useState(85000);
  const [viewingRecu, setViewingRecu] = useState(false);
  const [uploadingRecu, setUploadingRecu] = useState(false);
  const fileInputRef = useRef(null);

  const fetchDetails = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const i = await apiGetInfosDossier(token, dossier.code_dossier);
      setInfos(i);
    } catch { setInfos(null); }
    try {
      const p = await apiListPiecesJointes(token, dossier.code_dossier);
      setPieces(p);
    } catch { setPieces([]); }
    try {
      const u = await apiListDossiersUniversiteByDossier(token, dossier.code_dossier);
      setDossiersUniv(u);
    } catch {
      try {
        const all = await apiListDossiersUniversite(token);
        setDossiersUniv(all.filter(u => u.code_dossier === dossier.code_dossier));
      } catch { setDossiersUniv([]); }
    }
    try {
      setChecklist(await apiGetDossierChecklist(token, dossier.id));
    } catch { setChecklist(null); }
    try {
      const data = await apiGetPaiementCampusFrance(token, dossier.code_dossier);
      setPaiementCampusFrance(data.paiement);
      setMontantCampusFrance(data.montant || 85000);
    } catch {
      setPaiementCampusFrance(null);
      setMontantCampusFrance(85000);
    }
    setLoading(false);
  }, [token, dossier.code_dossier]);

  useEffect(() => { fetchDetails(); }, [fetchDetails]);

  const handlePreview = async (piece) => {
    setPreviewLoading(piece.id);
    try {
      const { url } = await apiGetPieceJointeUrl(token, piece.id);
      setPreview({ piece, url });
    } catch (e) { alert(e.message); }
    finally { setPreviewLoading(null); }
  };

  const isAdmin     = personnel.role?.includes('admin');
  const isSuperAdmin = personnel.role === 'superadmin';
  const isAdmission = personnel.role?.includes('admission');
  const isVisa      = personnel.role?.includes('visa');
  const isConseiller = isAdmin || isAdmission || isVisa;

  const handleAddPieceJointe = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!uploadType) { alert('Veuillez sélectionner un type de document.'); if (fileInputRef.current) fileInputRef.current.value = ''; return; }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('fichier', file);
      formData.append('codeDossier', dossier.code_dossier);
      formData.append('type', uploadType);
      await apiAddPieceJointe(token, formData);
      setUploadType('');
      const p = await apiListPiecesJointes(token, dossier.code_dossier);
      setPieces(p);
    } catch (err) { alert(err.message); } finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const handleUpdatePjStatus = async (id, status) => {
    const oldStatus = pieces.find(p => p.id === id)?.status;
    setPieces(prev => prev.map(p => p.id === id ? { ...p, status } : p));
    setUpdatingPj(id);
    try {
      await apiUpdatePieceJointeStatus(token, id, status);
    } catch (err) {
      setPieces(prev => prev.map(p => p.id === id ? { ...p, status: oldStatus } : p));
      alert(err.message);
    } finally { setUpdatingPj(null); }
  };

  const handleDeletePieceJointe = async (piece) => {
    if (!window.confirm(`Supprimer définitivement la pièce jointe "${piece.type || piece.nom}" ?\n\nCette action est irréversible.`)) return;
    setDeletingPj(piece.id);
    try {
      await apiDeletePieceJointe(token, piece.id);
      setPieces(prev => prev.filter(p => p.id !== piece.id));
    } catch (err) {
      alert(err.message || 'Erreur lors de la suppression');
    } finally { setDeletingPj(null); }
  };

  const handleDownloadUniversiteDoc = async (id, type) => {
    try {
      const url = type === 'lettre'
        ? await apiGetLettreMotivationUniversiteUrl(token, id)
        : await apiGetCvUniversiteUrl(token, id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) { alert(e.message); }
  };

  const handleUploadUniversiteDoc = async (id, type, file) => {
    setUploadingUnivDocs(prev => ({ ...prev, [type + id]: true }));
    try {
      const updated = type === 'lettre'
        ? await apiUploadLettreMotivationUniversite(token, id, file)
        : await apiUploadCvUniversite(token, id, file);
      setDossiersUniv(prev => prev.map(u => u.id === id ? updated : u));
    } catch (e) { alert(e.message); }
    finally { setUploadingUnivDocs(prev => ({ ...prev, [type + id]: false })); }
  };

  const handleDownloadAllPieces = async () => {
    if (pieces.length === 0) return;
    setDownloadingAll(true);
    try {
      const blob = await apiTelechargerPiecesJointesZip(token, dossier.code_dossier);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${dossier.code_dossier}_pieces.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Erreur lors du téléchargement des pièces jointes');
    } finally { setDownloadingAll(false); }
  };

  const handleUpdateInfosStatus = async (newStatus) => {
    if (!infos) return;
    const oldStatus = infos.status;
    setInfos(prev => ({ ...prev, status: newStatus }));
    setUpdatingInfos(true);
    try {
      await apiPutInfosDossier(token, dossier.code_dossier, {
        niveau_etude: infos.niveau_etude,
        pays_souhaite: infos.pays_souhaite,
        filieres: infos.filieres,
        nombre_fois_bac: infos.nombre_fois_bac,
        serie_bac: infos.serie_bac,
        formation_en_cours: infos.formation_en_cours,
        status: newStatus,
      });
    } catch (err) {
      setInfos(prev => ({ ...prev, status: oldStatus }));
      alert(err.message);
    } finally { setUpdatingInfos(false); }
  };

  const handleViewRecuCampusFrance = async () => {
    if (!paiementCampusFrance?.id) return;
    setViewingRecu(true);
    try {
      const { url } = await apiGetRecuCampusFranceUrl(token, paiementCampusFrance.id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      alert(err.message || 'Impossible d\'ouvrir le reçu');
    } finally {
      setViewingRecu(false);
    }
  };

  const handleUploadRecuCampusFrance = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
      alert('Format non accepté (PDF ou image uniquement)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Fichier trop volumineux (10 Mo maximum)');
      return;
    }
    setUploadingRecu(true);
    try {
      const formData = new FormData();
      formData.append('fichier', file);
      setPaiementCampusFrance(await apiUploadRecuCampusFrance(token, dossier.code_dossier, formData));
    } catch (err) {
      alert(err.message || 'Erreur lors de l\'envoi du reçu');
    } finally {
      setUploadingRecu(false);
    }
  };

  const handleChecklistChange = async (champ, valeur) => {
    const previous = checklist;
    setChecklist(current => ({ ...current, [champ]: valeur }));
    setUpdatingChecklist(champ);
    try {
      setChecklist(await apiUpdateDossierChecklist(token, dossier.id, champ, valeur));
    } catch (err) {
      setChecklist(previous);
      alert(err.message || 'Impossible de mettre à jour la checklist');
    } finally {
      setUpdatingChecklist(null);
    }
  };

  const completedChecklist = checklist ? CHECKLIST_ITEMS.filter(([field]) => checklist[field]).length : 0;
  const checklistProgress = Math.round((completedChecklist / CHECKLIST_ITEMS.length) * 100);
  const isChecklistItemLocked = field => {
    if (!checklist || updatingChecklist !== null) return true;
    const index = CHECKLIST_ITEMS.findIndex(([itemField]) => itemField === field);
    if (checklist[field]) return CHECKLIST_ITEMS.slice(index + 1).some(([itemField]) => checklist[itemField]);
    return index > 0 && !checklist[CHECKLIST_ITEMS[index - 1][0]];
  };

  const infoRow = { display:'flex', alignItems:'center', gap:'.6rem', padding:'.4rem 0', fontSize:'.875rem', color:'#334155' };
  const labelStyle = { color:'#64748b', minWidth:110, fontSize:'.8rem', fontWeight:500 };
  const btnPrimary = { background:'#c5a150', color:'#fff', border:'none', borderRadius:'.5rem', padding:'.4rem .85rem', fontSize:'.8rem', fontWeight:500, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'.35rem' };
  const btnGhost = { background:'#f1f5f9', color:'#475569', border:'1px solid #e2e8f0', borderRadius:'.5rem', padding:'.4rem .85rem', fontSize:'.8rem', fontWeight:500, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'.35rem' };

  const content = (
    <>
      {loading ? (
        <div style={{display:'flex',gap:'.6rem',alignItems:'center',color:'#94a3b8',padding:'3rem 0',justifyContent:'center'}}>
          <Loader size={18} className="auth-spinner"/> Chargement…
        </div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:'1.25rem'}}>

          {/* ── Header étudiant ── */}
          <div style={{display:'flex',alignItems:'center',gap:'1.25rem',background:'linear-gradient(135deg,#0c1c3f,#16244d)',borderRadius:'.875rem',padding:'1.25rem 1.5rem',color:'#fff',boxShadow:'0 8px 24px rgba(12,28,63,.25)'}}>
            <div style={{width:56,height:56,borderRadius:'50%',background:'rgba(255,255,255,.15)',boxShadow:'0 0 0 3px rgba(255,255,255,.25)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.25rem',fontWeight:700}}>
              {dossier.etudiant?.prenom?.charAt(0)}{dossier.etudiant?.nom?.charAt(0)}
            </div>
            {/* un console.log pour dossier */}
            {/* {console.log(dossier)} */}
            <div style={{flex:1}}>
              <div style={{fontSize:'1.1rem',fontWeight:700}}>{dossier.etudiant?.prenom} {dossier.etudiant?.nom}</div>
              <div style={{fontSize:'.8rem',opacity:.9,display:'flex',gap:'1rem',marginTop:'.25rem',flexWrap:'wrap'}}>
                <span style={{display:'flex',alignItems:'center',gap:'.25rem'}}><Mail size={12}/> {dossier.etudiant?.email}</span>
                <span style={{display:'flex',alignItems:'center',gap:'.25rem'}}><MapPin size={12}/> {dossier.etudiant?.ville || '—'} — {dossier.etudiant?.payes || '—'}</span>
                <span style={{display:'flex',alignItems:'center',gap:'.25rem'}}><User size={12}/> Lieu de naissance: {dossier.etudiant?.lieu_de_naissance || '—'}</span>
                {/* afficher son numero aussi */}
                <span style={{display:'flex',alignItems:'center',gap:'.25rem'}}><Phone size={12}/> Numéro: {dossier.etudiant?.telephone || '—'}</span>
                <span style={{display:'flex',alignItems:'center',gap:'.25rem'}}><Phone size={12}/> Tuteur: {dossier.etudiant?.numero_tuteur || '—'}</span>
                {/* bien formater la date de naissance */}
                <span style={{display:'flex',alignItems:'center',gap:'.25rem'}}><Calendar size={12}/> Date de naissance: {dossier.etudiant?.date_de_naissance ? new Date(dossier.etudiant.date_de_naissance).toLocaleDateString('fr-FR') : '—'}</span>
              </div>
            </div>
            <StatusBadge value={dossier.etudiant?.bloque ? 'INVALIDE' : 'VALIDE'} size="lg"/>
          </div>

          {/* ── Statuts dossier ── */}
          <SectionCard icon={Shield} title="Statuts du dossier" action={
            !isConseiller && <button style={btnPrimary} onClick={() => { setStatusMode(null); setStatusModal(true); }}><Pencil size={12}/> Tout modifier</button>
          }>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:'.75rem'}}>
              {[
                {label:'Statut CApAdmis', val:dossier.status, icon:FileText, mode:'status'},
                {label:'Status Campus France', val:dossier.status_admission, icon:Award, mode:'admission'},
                {label:'Visa', val:dossier.status_visa, icon:Globe, mode:'visa'},
              ].map(s => (
                <div key={s.label} style={{background:'#f8fafc',borderRadius:'.5rem',padding:'.75rem',textAlign:'center'}}>
                  <div style={{fontSize:'.75rem',color:'#64748b',marginBottom:'.4rem',display:'flex',alignItems:'center',justifyContent:'center',gap:'.25rem'}}>
                    <s.icon size={12} color="#64748b"/> {s.label}
                  </div>
                  <StatusBadge value={s.val} size="lg"/>
                  <button style={{...btnGhost,marginTop:'.5rem',fontSize:'.7rem',padding:'.2rem .5rem'}} onClick={() => { setStatusMode(s.mode); setStatusModal(true); }}>
                    <Pencil size={10}/> Modifier
                  </button>
                </div>
              ))}
              <div style={{background:'#f8fafc',borderRadius:'.5rem',padding:'.75rem',textAlign:'center'}}>
                <div style={{fontSize:'.75rem',color:'#64748b',marginBottom:'.4rem',display:'flex',alignItems:'center',justifyContent:'center',gap:'.25rem'}}>
                  <Calendar size={12} color="#64748b"/> Date de création
                </div>
                <div style={{fontSize:'.9rem',fontWeight:600,color:'#0f172a'}}>
                  {dossier.createdAt ? new Date(dossier.createdAt).toLocaleDateString('fr-FR') : '—'}
                </div>
              </div>
            </div>
            <div style={{marginTop:'1rem',display:'flex',gap:'.5rem',flexWrap:'wrap'}}>
              {dossier.etudiant?.email && (
                <>
                  <button style={btnGhost} onClick={() => openMessageModal(token, dossier.etudiant.email, `${dossier.etudiant.prenom} ${dossier.etudiant.nom}`)}>
                    <Send size={12}/> Message
                  </button>
                  {onOpenChat && (
                    <button style={btnGhost} onClick={() => onOpenChat(dossier.etudiant.email)}>
                      <MessageSquare size={12}/> Conversation
                    </button>
                  )}
                </>
              )}
            </div>
          </SectionCard>

          <SectionCard icon={CheckCircle} title="Checklist du dossier « Études en France »">
            {checklist ? (
              <div className="dossier-checklist">
                <div className="dossier-checklist__summary">
                  <div>
                    <strong>{completedChecklist} sur {CHECKLIST_ITEMS.length} tâches terminées</strong>
                    <span>{checklistProgress}% de progression</span>
                  </div>
                  <strong>{checklistProgress}%</strong>
                </div>
                <div className="dossier-checklist__progress" role="progressbar" aria-valuenow={checklistProgress} aria-valuemin="0" aria-valuemax="100">
                  <span style={{ width: `${checklistProgress}%` }} />
                </div>
                {CHECKLIST_PHASES.map(phase => {
                  const phaseCompleted = phase.items.filter(([field]) => checklist[field]).length;
                  return (
                    <div key={phase.title} className="dossier-checklist__phase">
                      <div className="dossier-checklist__phase-header">
                        <strong>{phase.title}</strong>
                        <span>{phaseCompleted}/{phase.items.length}</span>
                      </div>
                      <div className="dossier-checklist__items">
                        {phase.items.map(([field, label], itemIndex) => {
                          const locked = isChecklistItemLocked(field);
                          return (
                            <label
                              key={field}
                              className={`dossier-checklist__item${checklist[field] ? ' dossier-checklist__item--done' : ''}${locked ? ' dossier-checklist__item--locked' : ''}`}
                              title={locked && updatingChecklist === null ? (checklist[field] ? 'Décochez d’abord les étapes suivantes' : 'Terminez d’abord l’étape précédente') : ''}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(checklist[field])}
                                onChange={e => handleChecklistChange(field, e.target.checked)}
                                disabled={locked}
                              />
                              <span className="dossier-checklist__number">{itemIndex + 1}</span>
                              <span>{label}</span>
                              {updatingChecklist === field && <Loader size={14} className="auth-spinner" />}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ color:'#94a3b8', fontSize:'.85rem' }}>Checklist indisponible.</div>
            )}
          </SectionCard>

          {/* ── Infos académiques ── */}
          <SectionCard icon={BookOpen} title="Informations académiques" action={infos && (
            <div style={{display:'flex',alignItems:'center',gap:'.5rem',flexWrap:'wrap'}}>
              <button style={{...btnGhost,fontSize:'.75rem',padding:'.2rem .5rem'}} onClick={() => setInfosModal(true)} title="Modifier">
                <Pencil size={12}/> Modifier
              </button>
              <span style={{fontSize:'.75rem',color:'#64748b'}}>Statut :</span>
              <select
                className="form-select"
                style={{fontSize:'.75rem',padding:'.2rem .5rem',minWidth:120,borderRadius:'.4rem'}}
                value={infos.status || 'EN_ATTENTE'}
                onChange={e => handleUpdateInfosStatus(e.target.value)}
                disabled={updatingInfos}
              >
                {['EN_ATTENTE','VALIDE','INVALIDE'].map(s => <option key={s} value={s}>{STATUS_LABELS[s]||s}</option>)}
              </select>
              {updatingInfos && <Loader size={14} className="auth-spinner"/>}
            </div>
          )}>
            {infos ? (
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.35rem 1.5rem'}}>
                <div style={infoRow}><span style={labelStyle}><BookOpen size={13}/> Niveau actuel :</span> {infos.niveau_etude || '—'}</div>
                <div style={infoRow}><span style={labelStyle}><Globe size={13}/> Pays souhaité :</span> {infos.pays_souhaite || '—'}</div>
                <div style={{...infoRow,gridColumn:'span 2'}}><span style={labelStyle}><FolderOpen size={13}/> Filières souhaitées :</span> {infos.filieres?.join(', ') || '—'}</div>
                <div style={infoRow}><span style={labelStyle}><Calendar size={13}/> Série bac :</span> {infos.serie_bac || '—'}</div>
                <div style={infoRow}><span style={labelStyle}><Calendar size={13}/> Nombre de fois au bac :</span> {infos.nombre_fois_bac ?? '—'}</div>
                <div style={{...infoRow,gridColumn:'span 2'}}><span style={labelStyle}><BookOpen size={13}/> Formation en cours :</span> {infos.formation_en_cours || '—'}</div>
                <div style={infoRow}><span style={labelStyle}><Shield size={13}/> Statut :</span><StatusBadge value={infos.status}/></div>
                <div style={infoRow}><span style={labelStyle}><CheckCircle size={13}/> Paiement :</span><StatusBadge value={infos.paiement?'VALIDE':'INVALIDE'}/></div>
              </div>
            ) : (
              <p style={{color:'#94a3b8',fontSize:'.875rem',margin:0}}>Aucune information académique renseignée.</p>
            )}
          </SectionCard>

          {/* ── Paiement Campus France ── */}
          <SectionCard icon={CreditCard} title="Paiement des frais Campus France">
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'.75rem'}}>
              <div style={{background:'#f8fafc',borderRadius:'.5rem',padding:'.75rem'}}>
                <div style={{fontSize:'.75rem',color:'#64748b',marginBottom:'.35rem'}}>Montant</div>
                <div style={{fontSize:'1rem',fontWeight:700,color:'#0f172a'}}>{montantCampusFrance.toLocaleString('fr-FR')} FCFA</div>
              </div>
              <div style={{background:'#f8fafc',borderRadius:'.5rem',padding:'.75rem'}}>
                <div style={{fontSize:'.75rem',color:'#64748b',marginBottom:'.35rem'}}>Statut du reçu</div>
                <span style={{
                  background:paiementCampusFrance?.recu?'#dcfce7':'#ffedd5',
                  color:paiementCampusFrance?.recu?'#166534':'#9a3412',
                  border:`1px solid ${paiementCampusFrance?.recu?'#bbf7d0':'#fed7aa'}`,
                  padding:'.5rem 1rem',borderRadius:'999px',fontSize:'.85rem',fontWeight:600,display:'inline-flex',alignItems:'center',gap:'.3rem',
                }}>
                  {paiementCampusFrance?.recu ? 'Reçu déposé' : 'En attente du reçu'}
                </span>
              </div>
              <div style={{background:'#f8fafc',borderRadius:'.5rem',padding:'.75rem'}}>
                <div style={{fontSize:'.75rem',color:'#64748b',marginBottom:'.35rem'}}>Date de dépôt</div>
                <div style={{fontSize:'.9rem',fontWeight:600,color:'#0f172a'}}>
                  {paiementCampusFrance?.date_depot ? new Date(paiementCampusFrance.date_depot).toLocaleDateString('fr-FR') : '—'}
                </div>
              </div>
            </div>
            <div style={{marginTop:'1rem',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'.75rem',flexWrap:'wrap',background:'#fbfaf7',border:'1px solid #eef2f7',borderRadius:'.5rem',padding:'.75rem .9rem'}}>
              <div style={{display:'flex',alignItems:'center',gap:'.6rem',minWidth:0}}>
                <div style={{width:34,height:34,borderRadius:'.5rem',background:'#f5f0e4',display:'flex',alignItems:'center',justifyContent:'center',color:'#0c1c3f',flexShrink:0}}>
                  <FileText size={16}/>
                </div>
                <div style={{minWidth:0}}>
                  <div style={{fontSize:'.85rem',fontWeight:600,color:'#1e293b'}}>Reçu de paiement</div>
                  <div style={{fontSize:'.75rem',color:'#64748b',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                    {paiementCampusFrance?.recu || 'Aucun reçu déposé par l’étudiant'}
                  </div>
                </div>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:'.5rem',flexWrap:'wrap'}}>
                {paiementCampusFrance?.recu && (
                  <button style={btnPrimary} onClick={handleViewRecuCampusFrance} disabled={viewingRecu}>
                    {viewingRecu ? <Loader size={12} className="auth-spinner"/> : <Eye size={12}/>} Voir le reçu
                  </button>
                )}
                {isSuperAdmin && (
                  <label style={{...btnPrimary, cursor: uploadingRecu ? 'wait' : 'pointer', opacity: uploadingRecu ? .7 : 1}}>
                    {uploadingRecu ? <Loader size={12} className="auth-spinner"/> : <Upload size={12}/>}
                    {uploadingRecu ? 'Envoi…' : paiementCampusFrance?.recu ? 'Remplacer le reçu' : 'Téléverser le reçu'}
                    <input type="file" accept="application/pdf,image/*" hidden disabled={uploadingRecu} onChange={handleUploadRecuCampusFrance} />
                  </label>
                )}
              </div>
            </div>
          </SectionCard>

          {/* ── Pièces jointes ── */}
          <SectionCard icon={FileText} title={`Pièces jointes (${pieces.length})`} action={
            <div style={{display:'flex',alignItems:'center',gap:'.5rem',flexWrap:'wrap'}}>
              {isConseiller && pieces.length > 0 && (
                <button
                  style={{...btnGhost,fontSize:'.75rem',padding:'.2rem .5rem'}}
                  onClick={handleDownloadAllPieces}
                  disabled={downloadingAll}
                  title="Télécharger toutes les pièces jointes (organisées par type)"
                >
                  {downloadingAll ? <Loader size={12} className="auth-spinner"/> : <Download size={12}/>}
                  {downloadingAll ? 'Préparation…' : 'Tout télécharger'}
                </button>
              )}
              <select
                className="form-select"
                style={{fontSize:'.75rem',padding:'.25rem .5rem',borderRadius:'.4rem',minWidth:160}}
                value={uploadType}
                onChange={e => setUploadType(e.target.value)}
                disabled={uploading}
              >
                <option value="">Type de document…</option>
                {PJ_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <label style={{...btnPrimary,cursor:'pointer',opacity:uploadType?1:.6}}>
                <Upload size={12}/> Ajouter
                <input ref={fileInputRef} type="file" style={{display:'none'}} onChange={handleAddPieceJointe} disabled={uploading || !uploadType}/>
              </label>
            </div>
          }>
            {uploading && (
              <div style={{display:'flex',alignItems:'center',gap:'.5rem',color:'#64748b',fontSize:'.8rem',marginBottom:'.75rem'}}>
                <Loader size={14} className="auth-spinner"/> Upload en cours…
              </div>
            )}
            {pieces.length === 0 ? (
              <div style={{textAlign:'center',padding:'1.5rem',color:'#94a3b8',fontSize:'.875rem'}}>
                <FileText size={32} strokeWidth={1.2} style={{marginBottom:'.5rem',opacity:.5}}/>
                <p style={{margin:0}}>Aucune pièce jointe.</p>
              </div>  
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:'.5rem'}}>
                {pieces.map(p => (
                  <div key={p.id} style={{display:'flex',alignItems:'center',gap:'.75rem',background:'#f8fafc',borderRadius:'.5rem',padding:'.6rem .9rem',fontSize:'.85rem',border:'1px solid #eef2f7'}}>
                    <div style={{width:32,height:32,borderRadius:'.4rem',background:'#e0e7ff',display:'flex',alignItems:'center',justifyContent:'center',color:'#4338ca',flexShrink:0}}>
                      <FileText size={16}/>
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:500,color:'#1e293b',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.nom || p.type}</div>
                      <div style={{fontSize:'.75rem',color:'#64748b'}}>{p.type} • {new Date(p.date_creation||p.createdAt).toLocaleDateString('fr-FR')}</div>
                    </div>
                    <select
                      className="form-select"
                      style={{fontSize:'.75rem',padding:'.25rem .5rem',borderRadius:'.4rem',maxWidth:160}}
                      value={p.status || 'EN_COURS_DE_VERIFICATION'}
                      onChange={e => handleUpdatePjStatus(p.id, e.target.value)}
                      disabled={updatingPj === p.id}
                    >
                      {PJ_STATUS_OPTIONS.map(s => <option key={s} value={s}>{PJ_STATUS_LABELS[s]}</option>)}
                    </select>
                    <button style={{...btnPrimary,padding:'.35rem .6rem'}} onClick={() => handlePreview(p)} disabled={previewLoading === p.id} title="Voir">
                      {previewLoading === p.id ? <Loader size={14} className="auth-spinner"/> : <Eye size={14}/>}
                    </button>
                    {isAdmin && (
                      <button
                        style={{...btnGhost,padding:'.35rem .6rem',color:'#dc2626',borderColor:'#fecaca'}}
                        onClick={() => handleDeletePieceJointe(p)}
                        disabled={deletingPj === p.id}
                        title="Supprimer"
                      >
                        {deletingPj === p.id ? <Loader size={14} className="auth-spinner"/> : <Trash2 size={14}/>}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* ── Statuts Universités ── */}
          <SectionCard icon={School} title={`Statuts Universités (${dossiersUniv.length})`} action={(isAdmin || isAdmission) ? (
            <button style={btnPrimary} onClick={() => setUnivModal({})}><Plus size={12}/> Ajouter</button>
          ) : null}>
            {dossiersUniv.length === 0 ? (
              <div style={{textAlign:'center',padding:'1.5rem',color:'#94a3b8',fontSize:'.875rem'}}>
                <School size={32} strokeWidth={1.2} style={{marginBottom:'.5rem',opacity:.5}} />
                <p style={{margin:0}}>Aucun dossier université déposé.</p>
              </div>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:'.5rem'}}>
                {dossiersUniv.map(u => {
                  const stColor = u.statut === 'accepte' ? {bg:'#dcfce7',text:'#166534',border:'#bbf7d0'} :
                                  u.statut === 'refuse' ? {bg:'#fee2e2',text:'#991b1b',border:'#fecaca'} :
                                  {bg:'#ffedd5',text:'#9a3412',border:'#fed7aa'};
                  const avisColor = u.avis_etudiant ? AVIS_ETUDIANT_COLORS[u.avis_etudiant] : null;
                  return (
                    <div key={u.id} style={{display:'flex',alignItems:'flex-start',gap:'.75rem',background:'#f8fafc',borderRadius:'.5rem',padding:'.75rem .9rem',fontSize:'.85rem',border:'1px solid #eef2f7'}}>
                      <div style={{width:32,height:32,borderRadius:'.4rem',background:'#e0e7ff',display:'flex',alignItems:'center',justifyContent:'center',color:'#4338ca',flexShrink:0}}>
                        <School size={16} />
                      </div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontWeight:600,color:'#1e293b',marginBottom:'.15rem'}}>{u.universite}</div>
                        <div style={{fontSize:'.78rem',color:'#64748b',display:'flex',gap:'.6rem',flexWrap:'wrap'}}>
                          <span>{u.filiere}</span>
                          <span>•</span>
                          <span>{u.ville}, {u.pays}</span>
                          {u.region && <><span>•</span><span>{u.region}</span></>}
                        </div>
                        {u.message_universite && (
                          <div style={{marginTop:'.4rem',fontSize:'.78rem',color:'#475569',fontStyle:'italic',background:'#fff',padding:'.4rem .6rem',borderRadius:'.4rem',border:'1px solid #e2e8f0'}}>
                            « {u.message_universite} »
                          </div>
                        )}
                        <div style={{marginTop:'.5rem',display:'flex',flexWrap:'wrap',gap:'.5rem',alignItems:'center'}}>
                          {u.lettre_motivation && (
                            <button
                              style={{...btnGhost,padding:'.25rem .5rem',fontSize:'.72rem',color:'#0c1c3f',borderColor:'#e2e8f0'}}
                              onClick={() => handleDownloadUniversiteDoc(u.id, 'lettre')}
                              title="Télécharger la lettre de motivation"
                            >
                              <FileText size={12}/> Lettre de motivation
                            </button>
                          )}
                          {u.cv && (
                            <button
                              style={{...btnGhost,padding:'.25rem .5rem',fontSize:'.72rem',color:'#0c1c3f',borderColor:'#e2e8f0'}}
                              onClick={() => handleDownloadUniversiteDoc(u.id, 'cv')}
                              title="Télécharger le CV"
                            >
                              <FileText size={12}/> CV
                            </button>
                          )}
                          {isSuperAdmin && (
                            <>
                              <label style={{...btnGhost,padding:'.25rem .5rem',fontSize:'.72rem',cursor:'pointer',opacity:uploadingUnivDocs['lettre'+u.id]?0.6:1}}>
                                <Upload size={12}/> {u.lettre_motivation ? 'Remplacer lettre' : 'Lettre de motivation'}
                                <input
                                  type="file"
                                  accept="application/pdf,image/*"
                                  style={{display:'none'}}
                                  disabled={uploadingUnivDocs['lettre'+u.id]}
                                  onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (f) handleUploadUniversiteDoc(u.id, 'lettre', f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <label style={{...btnGhost,padding:'.25rem .5rem',fontSize:'.72rem',cursor:'pointer',opacity:uploadingUnivDocs['cv'+u.id]?0.6:1}}>
                                <Upload size={12}/> {u.cv ? 'Remplacer CV' : 'CV'}
                                <input
                                  type="file"
                                  accept="application/pdf,image/*"
                                  style={{display:'none'}}
                                  disabled={uploadingUnivDocs['cv'+u.id]}
                                  onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (f) handleUploadUniversiteDoc(u.id, 'cv', f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </>
                          )}
                          {u.avis_etudiant && avisColor ? (
                            <span style={{fontSize:'.72rem',fontWeight:600,background:avisColor.bg,color:avisColor.text,border:`1px solid ${avisColor.border}`,padding:'.15rem .5rem',borderRadius:'999px'}}>
                              {AVIS_ETUDIANT_OPTIONS.find(s => s.value === u.avis_etudiant)?.label}
                            </span>
                          ) : (
                            <span style={{fontSize:'.72rem',color:'#94a3b8'}}>Avis étudiant : en attente</span>
                          )}
                        </div>
                      </div>
                      <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:'.4rem',flexShrink:0}}>
                        <span style={{fontSize:'.72rem',fontWeight:600,background:stColor.bg,color:stColor.text,border:`1px solid ${stColor.border}`,padding:'.15rem .5rem',borderRadius:'999px'}}>
                          {UNIV_STATUS_OPTIONS.find(s => s.value === u.statut)?.label || u.statut}
                        </span>
                        {(isAdmin || isAdmission) && (
                          <div style={{display:'flex',gap:'.25rem'}}>
                            <button style={{...btnGhost,padding:'.25rem .4rem',fontSize:'.7rem'}} onClick={() => setUnivModal(u)} title="Modifier"><Pencil size={12}/></button>
                            <button style={{...btnGhost,padding:'.25rem .4rem',fontSize:'.7rem',color:'#dc2626'}} onClick={async () => {
                              if (!window.confirm('Supprimer ce dossier université ?')) return;
                              setDeletingUniv(u.id);
                              const oldList = dossiersUniv;
                              setDossiersUniv(prev => prev.filter(x => x.id !== u.id));
                              try { await apiDeleteDossierUniversite(token, u.id); } catch (e) { alert(e.message); setDossiersUniv(oldList); } finally { setDeletingUniv(null); }
                            }} disabled={deletingUniv === u.id} title="Supprimer">
                              {deletingUniv === u.id ? <Loader size={12} className="auth-spinner"/> : <Trash2 size={12}/>}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

        </div>
      )}
    </>
  );

  if (asPage) {
    return (
      <div className="cons-page" style={{padding:'1.5rem',maxWidth:1200,margin:'0 auto',background:'#f8fafc',minHeight:'100vh'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'1.5rem'}}>
          <div>
            <div style={{fontSize:'.75rem',color:'#64748b',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:'.25rem'}}>Dossier étudiant</div>
            <h1 style={{margin:0,fontSize:'1.5rem',color:'#1e293b',fontWeight:800}}>{dossier.code_dossier}</h1>
          </div>
          <button className="form-back" onClick={onClose}><ArrowLeft size={15} /> Retour aux dossiers</button>
        </div>
        {content}
        {statusModal && (
          <ModalChangerStatut token={token} dossier={dossier} isAdmin={isAdmin} isAdmission={isAdmission} isVisa={isVisa} mode={statusMode}
            onClose={() => setStatusModal(false)} onSuccess={updated => { setStatusModal(false); if (onRefresh) onRefresh(updated); }}/>
        )}
        {univModal !== null && (
          <ModalDossierUniversite token={token} codeDossier={dossier.code_dossier} initial={univModal.id ? univModal : undefined}
            onClose={() => setUnivModal(null)} onSuccess={() => {
              apiListDossiersUniversiteByDossier(token, dossier.code_dossier)
                .then(u => setDossiersUniv(u))
                .catch(() => setDossiersUniv([]));
            }} />
        )}
        {preview && (
          <ModalPreviewPJ piece={preview.piece} url={preview.url} onClose={() => setPreview(null)} />
        )}
        {infosModal && infos && (
          <ModalInfosAcademiques token={token} codeDossier={dossier.code_dossier} infos={infos} onClose={() => setInfosModal(false)} onSuccess={newInfos => setInfos(newInfos)} />
        )}
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 800, width: '92vw', maxHeight: '92vh', overflow: 'auto', borderRadius:'.75rem',padding:0 }} onClick={ev => ev.stopPropagation()}>
        <div className="modal__header" style={{background:'#f8fafc',borderBottom:'1px solid #e2e8f0',padding:'1rem 1.25rem'}}>
          <h3 className="modal__title" style={{fontSize:'1.05rem',display:'flex',alignItems:'center',gap:'.5rem'}}>
            <span style={{background:'#0c1c3f',color:'#fff',padding:'.15rem .6rem',borderRadius:'.4rem',fontSize:'.8rem'}}>{dossier.code_dossier}</span>
            Dossier étudiant
          </h3>
          <button className="modal__close" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal__body" style={{padding:'1.25rem',background:'#f8fafc',position:'relative'}}>
          {content}
          {downloadingAll && (
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(248, 250, 252, 0.9)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '.75rem',
              zIndex: 10,
              borderRadius: '0 0 .75rem .75rem',
            }}>
              <Loader size={32} className="auth-spinner" />
              <span style={{ color: '#0c1c3f', fontWeight: 600, fontSize: '.9rem' }}>Préparation du téléchargement…</span>
            </div>
          )}
        </div>
        {statusModal && (
          <ModalChangerStatut token={token} dossier={dossier} isAdmin={isAdmin} isAdmission={isAdmission} isVisa={isVisa} mode={statusMode}
            onClose={() => setStatusModal(false)} onSuccess={() => { setStatusModal(false); onRefresh(); }}/>
        )}
        {univModal !== null && (
          <ModalDossierUniversite token={token} codeDossier={dossier.code_dossier} initial={univModal.id ? univModal : undefined}
            onClose={() => setUnivModal(null)} onSuccess={() => {
              apiListDossiersUniversiteByDossier(token, dossier.code_dossier)
                .then(u => setDossiersUniv(u))
                .catch(() => setDossiersUniv([]));
            }} />
        )}
        {preview && (
          <ModalPreviewPJ piece={preview.piece} url={preview.url} onClose={() => setPreview(null)} />
        )}
        {infosModal && infos && (
          <ModalInfosAcademiques token={token} codeDossier={dossier.code_dossier} infos={infos} onClose={() => setInfosModal(false)} onSuccess={newInfos => setInfos(newInfos)} />
        )}
      </div>
    </div>
  );
}
