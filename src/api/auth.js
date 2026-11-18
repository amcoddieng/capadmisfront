const API_URL = import.meta.env.VITE_API_URL;
const BASE = API_URL ? `${API_URL.replace(/\/$/, '')}/api` : '/api';
// const BASE = 'http://localhost:3000/api';

/* ── In-memory token & user store (never in localStorage) ── */
let _studentToken = null;
let _studentData = null;
let _studentDossierCode = null;
let _personnelToken = null;
let _personnelData = null;

export function setStudentToken(t) { _studentToken = t; }
export function getStudentToken() { return _studentToken; }
export function setPersonnelToken(t) { _personnelToken = t; }
export function getPersonnelToken() { return _personnelToken; }

/* ── Fetch wrapper : refresh auto sur 401 / 403 ── */
async function authFetch(url, options = {}) {
  const opts = { ...options, credentials: 'include' };

  let res = await fetch(url, opts);

  if (res.status === 401 || res.status === 403) {
    const authHeader = opts.headers?.Authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const refreshed = await apiRefresh();
        opts.headers = { ...opts.headers, Authorization: `Bearer ${refreshed.accessToken}` };
        res = await fetch(url, opts);
      } catch (_) {
        /* refresh échoué : on laisse le 401/403 passer */
      }
    }
  }

  return res;
}

export async function apiLogin(email, mdp) {
  const res = await authFetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify({ email, mdp }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Email ou mot de passe incorrect');
  return data;
}

export async function apiRegister(payload) {
  const res = await authFetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Erreur lors de l'inscription");
  return data;
}

export async function apiSubmitLandingLead(payload) {
  const res = await authFetch(`${BASE}/landing-leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'envoi du formulaire');
  return data;
}

export async function apiContacterMoi(payload) {
  const res = await authFetch(`${BASE}/contacter-moi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'envoi du message');
  return data;
}

export async function apiListContacts(token) {
  const res = await authFetch(`${BASE}/contacter-moi`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.data;
}

export async function apiGetContact(token, id) {
  const res = await authFetch(`${BASE}/contacter-moi/${id}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.data;
}

export async function apiUpdateContact(token, id, payload) {
  const res = await authFetch(`${BASE}/contacter-moi/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.data;
}

export async function apiDeleteContact(token, id) {
  const res = await authFetch(`${BASE}/contacter-moi/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data;
}

export async function apiUpdateContactCallStatus(token, id, statut) {
  const res = await authFetch(`${BASE}/contacter-moi/${id}/appele`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify({ statut }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.data;
}

export async function apiGetDossier(token) {
  const res = await authFetch(`${BASE}/dossiers/moi`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible de récupérer le dossier');
  return data.dossier;
}

export async function apiGetMe(token) {
  const res = await authFetch(`${BASE}/etudiants/me`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible de récupérer le profil');
  return data.etudiant;
}

export async function apiUpdateMe(token, payload) {
  const res = await authFetch(`${BASE}/etudiants/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la mise à jour');
  return data.etudiant;
}

export async function apiListPiecesJointes(token, codeDossier) {
  const res = await authFetch(`${BASE}/pieces-jointes/dossier/${codeDossier}`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible de récupérer les pièces jointes');
  return data.pieces;
}

export async function apiGetPieceJointeUrl(token, id) {
  const res = await authFetch(`${BASE}/pieces-jointes/${id}`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible d\'obtenir l\'URL');
  return data;
}

export async function apiTelechargerPiecesJointesZip(token, codeDossier) {
  const res = await authFetch(`${BASE}/pieces-jointes/dossier/${codeDossier}/telecharger`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || 'Impossible de télécharger les pièces jointes');
  }
  return res.blob();
}

export async function apiAddPieceJointe(token, formData) {
  const res = await authFetch(`${BASE}/pieces-jointes/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'ajout');
  return data.piece;
}

export async function apiReplacePieceJointe(token, id, formData) {
  const res = await authFetch(`${BASE}/pieces-jointes/${id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors du remplacement');
  return data.piece;
}

export async function apiDeletePieceJointe(token, id) {
  const res = await authFetch(`${BASE}/pieces-jointes/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la suppression');
  return data;
}

export async function apiUpdatePieceJointeStatus(token, id, status) {
  const res = await authFetch(`${BASE}/pieces-jointes/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.piece;
}

export async function apiGetPaiementCampusFrance(token, codeDossier) {
  const res = await authFetch(`${BASE}/paiements-campus-france/dossier/${codeDossier}`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible de récupérer le paiement Campus France');
  return data;
}

export async function apiUploadRecuCampusFrance(token, codeDossier, formData) {
  const res = await authFetch(`${BASE}/paiements-campus-france/dossier/${codeDossier}/recu`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'envoi du reçu');
  return data.paiement;
}

export async function apiGetRecuCampusFranceUrl(token, id) {
  const res = await authFetch(`${BASE}/paiements-campus-france/${id}/recu`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible d\'obtenir le reçu');
  return data;
}

export async function apiGetInfosDossier(token, codeDossier) {
  const res = await authFetch(`${BASE}/infos-dossier/${codeDossier}`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible de récupérer les infos dossier');
  return data.infos;
}

export async function apiPostInfosDossier(token, payload) {
  const res = await authFetch(`${BASE}/infos-dossier/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la création des infos dossier');
  return data.infos;
}

export async function apiPutInfosDossier(token, codeDossier, payload) {
  const res = await authFetch(`${BASE}/infos-dossier/${codeDossier}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la mise à jour des infos dossier');
  return data.infos;
}

export async function apiPatchPaiement(token, codeDossier, paiement) {
  const res = await authFetch(`${BASE}/infos-dossier/${codeDossier}/paiement`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify({ paiement }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la mise à jour du paiement');
  return data.infos;
}

export async function apiGenererCode(email, type) {
  const res = await authFetch(`${BASE}/codes-temporaires/generer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify({ email, type }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Erreur lors de l'envoi du code");
  return data;
}

export async function apiModifierInfosCode(payload) {
  const res = await authFetch(`${BASE}/codes-temporaires/modifier-infos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Code invalide ou expiré');
  return data;
}

export async function apiModifierMdpCode(email, code, nouveau_mdp) {
  const res = await authFetch(`${BASE}/codes-temporaires/modifier-mot-de-passe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify({ email, code, nouveau_mdp }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Code invalide ou expiré');
  return data;
}

export function saveSession(token, etudiant, codeDossier) {
  _studentToken = token;
  _studentData = etudiant || null;
  _studentDossierCode = codeDossier || null;
}

export function clearSession() {
  _studentToken = null;
  _studentData = null;
  _studentDossierCode = null;
}

export function getSession() {
  return { token: _studentToken, etudiant: _studentData, codeDossier: _studentDossierCode };
}

export function getStartPath() {
  return _studentToken ? '/dashboard' : '/inscription';
}

/* ── Personnel ── */
export async function apiPersonnelLogin(email, mdp) {
  const res = await authFetch(`${BASE}/personnel/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify({ email, mdp }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Email ou mot de passe incorrect');
  return data;
}

export function savePersonnelSession(token, personnel) {
  _personnelToken = token;
  _personnelData = personnel || null;
}

export function clearPersonnelSession() {
  _personnelToken = null;
  _personnelData = null;
}

export function getPersonnelSession() {
  return { token: _personnelToken, personnel: _personnelData };
}

/* ── Gestion Personnel ── */
export async function apiListPersonnel(token) {
  const res = await authFetch(`${BASE}/personnel/liste`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.personnel;
}

export async function apiListConseillers(token) {
  const res = await authFetch(`${BASE}/personnel/conseillers`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.conseillers;
}

export async function apiCreatePersonnel(token, payload) {
  const res = await authFetch(`${BASE}/personnel/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.personnel;
}

export async function apiUpdatePersonnel(token, id, payload) {
  const res = await authFetch(`${BASE}/personnel/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.personnel;
}

export async function apiDeletePersonnel(token, id) {
  const res = await authFetch(`${BASE}/personnel/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data;
}

export async function apiToggleBlockPersonnel(token, id) {
  const res = await authFetch(`${BASE}/personnel/${id}/bloquer`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.personnel;
}

/* ── Gestion Étudiants ── */
export async function apiListEtudiants(token) {
  const res = await authFetch(`${BASE}/etudiants/`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.etudiants;
}

export async function apiCreateEtudiant(token, payload) {
  const res = await authFetch(`${BASE}/etudiants/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data;
}

export async function apiUpdateEtudiant(token, id, payload) {
  const res = await authFetch(`${BASE}/etudiants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.etudiant;
}

export async function apiDeleteEtudiant(token, id) {
  const res = await authFetch(`${BASE}/etudiants/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data;
}

export async function apiToggleBlockEtudiant(token, id) {
  const res = await authFetch(`${BASE}/etudiants/${id}/bloquer`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.etudiant;
}

/* ── Gestion Dossiers (conseiller) ── */
export async function apiGetMesDossiers(token) {
  const res = await authFetch(`${BASE}/dossiers/mes-dossiers`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.dossiers;
}

/* ── Gestion Dossiers (admin) ── */
export async function apiListDossiers(token) {
  const res = await authFetch(`${BASE}/dossiers/`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.dossiers;
}

export async function apiAssignConseiller(token, id, type, conseiller_id) {
  const res = await authFetch(`${BASE}/dossiers/${id}/conseiller`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify({ type, conseiller_id }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.dossier;
}

export async function apiUpdateDossierStatus(token, id, payload) {
  const res = await authFetch(`${BASE}/dossiers/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.dossier;
}

export async function apiGetDossierChecklist(token, id) {
  const res = await authFetch(`${BASE}/dossiers/${id}/checklist`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.checklist;
}

export async function apiUpdateDossierChecklist(token, id, champ, valeur) {
  const res = await authFetch(`${BASE}/dossiers/${id}/checklist`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify({ champ, valeur }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.checklist;
}

/* ── Notifications ── */
export async function apiGetNotifications(token) {
  const res = await authFetch(`${BASE}/notifications`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.notifications;
}

export async function apiMarkNotifRead(token, id) {
  const res = await authFetch(`${BASE}/notifications/${id}/lu`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.notification;
}

export async function apiMarkAllNotifsRead(token) {
  const res = await authFetch(`${BASE}/notifications/tout-lire`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data;
}

/* ── Messagerie ── */
export async function apiSendMessage(token, destinataire, contenu) {
  const res = await authFetch(`${BASE}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, credentials: 'include',
    body: JSON.stringify({ destinataire, contenu }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.data;
}

export async function apiGetConversations(token) {
  const res = await authFetch(`${BASE}/messages`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.conversations;
}

export async function apiGetMessages(token, interlocuteur) {
  const enc = encodeURIComponent(interlocuteur);
  const res = await authFetch(`${BASE}/messages/${enc}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.messages;
}

export async function apiGetUnreadMessages(token) {
  const res = await authFetch(`${BASE}/messages/non-lus`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur');
  return data.non_lus;
}

/* ── Dossiers Université ── */
export async function apiCreateDossierUniversite(token, payload) {
  const res = await authFetch(`${BASE}/dossiers-universite/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la création');
  return data;
}

export async function apiListDossiersUniversite(token) {
  const res = await authFetch(`${BASE}/dossiers-universite/`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors du chargement');
  return data.dossiersUniversite || [];
}

export async function apiListDossiersUniversiteByDossier(token, codeDossier) {
  const res = await authFetch(`${BASE}/dossiers-universite/dossier/${encodeURIComponent(codeDossier)}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors du chargement');
  return data.dossiersUniversite || [];
}

export async function apiGetDossierUniversite(token, id) {
  const res = await authFetch(`${BASE}/dossiers-universite/${id}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Introuvable');
  return data.dossierUniversite;
}

export async function apiUpdateDossierUniversite(token, id, payload) {
  const res = await authFetch(`${BASE}/dossiers-universite/${id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la mise à jour');
  return data;
}

export async function apiDeleteDossierUniversite(token, id) {
  const res = await authFetch(`${BASE}/dossiers-universite/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de la suppression');
  return data;
}

export async function apiUpdateAvisEtudiant(token, id, avis) {
  const res = await authFetch(`${BASE}/dossiers-universite/${id}/avis`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, credentials: 'include',
    body: JSON.stringify({ avis }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'enregistrement');
  return data.dossierUniversite;
}

export async function apiUploadLettreMotivationUniversite(token, id, file) {
  const formData = new FormData();
  formData.append('fichier', file);
  const res = await authFetch(`${BASE}/dossiers-universite/${id}/lettre-motivation`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'upload');
  return data.dossierUniversite;
}

export async function apiUploadCvUniversite(token, id, file) {
  const formData = new FormData();
  formData.append('fichier', file);
  const res = await authFetch(`${BASE}/dossiers-universite/${id}/cv`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur lors de l\'upload');
  return data.dossierUniversite;
}

export async function apiGetLettreMotivationUniversiteUrl(token, id) {
  const res = await authFetch(`${BASE}/dossiers-universite/${id}/lettre-motivation`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Document introuvable');
  return data.url;
}

export async function apiGetCvUniversiteUrl(token, id) {
  const res = await authFetch(`${BASE}/dossiers-universite/${id}/cv`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Document introuvable');
  return data.url;
}

export async function apiRefresh() {
  const res = await authFetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Session expirée');
  if (data.userType === 'personnel') {
    _personnelToken = data.accessToken;
    _personnelData = data.personnel || null;
  } else {
    _studentToken = data.accessToken;
    _studentData = data.etudiant || null;
  }
  return data;
}

export async function initSession() {
  try {
    await apiRefresh();
    if (_studentToken && !_studentDossierCode) {
      try {
        const dossier = await apiGetDossier(_studentToken);
        _studentDossierCode = dossier?.code_dossier || null;
      } catch (_) {
        /* pas de dossier, ce n'est pas bloquant */
      }
    }
  } catch (_) {
    /* pas de session active, c'est normal */
  }
}

export async function apiLogout() {
  await authFetch(`${BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

/* ── Dashboard stats ── */
export async function apiGetDashboardAdmin(token) {
  const res = await authFetch(`${BASE}/dashboard/admin`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur dashboard admin');
  return data;
}

export async function apiGetDashboardConseiller(token) {
  const res = await authFetch(`${BASE}/dashboard/conseiller`, {
    headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Erreur dashboard conseiller');
  return data;
}
