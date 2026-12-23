import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, sendPasswordResetEmail, updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, collection, getDocs, query, orderBy, limit, deleteDoc, where
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { firebaseConfig, ADMIN_EMAIL, CODIGO_CONVITE } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function traduzErro(e) {
  const c = e && e.code ? e.code : '';
  if (c.includes('email-already-in-use')) return 'Este e-mail já tem conta. Use Entrar.';
  if (c.includes('invalid-email')) return 'E-mail inválido.';
  if (c.includes('weak-password')) return 'Senha fraca. Use pelo menos 6 caracteres.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'E-mail ou senha incorretos.';
  if (c.includes('too-many-requests')) return 'Muitas tentativas. Espere um pouco e tente de novo.';
  if (c.includes('network')) return 'Sem conexão com a internet.';
  if (c.includes('permission-denied')) return 'Sem permissão. Confira as regras do banco no Firebase.';
  return 'Algo deu errado. Tente de novo.';
}

const Nuvem = {
  usuario: null,
  ehAdmin: false,
  aoMudarLogin: function () {},

  async cadastrar(nome, email, senha, codigo) {
    nome = (nome || '').trim();
    if (nome.length < 2) throw new Error('Digite seu nome.');
    if (codigo !== CODIGO_CONVITE) throw new Error('Código de convite incorreto.');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, senha);
      await updateProfile(cred.user, { displayName: nome });
      await setDoc(doc(db, 'jogadores', cred.user.uid), {
        nome: nome, email: email, criadoEm: Date.now(), ultimoAcesso: Date.now(), partidas: 0, progresso: null
      });
      await setDoc(doc(db, 'ranking', cred.user.uid), { nome: nome, pontos: 0, partidas: 0, melhor: 0 });
      return cred.user;
    } catch (e) { throw new Error(traduzErro(e)); }
  },

  async entrar(email, senha) {
    try { return (await signInWithEmailAndPassword(auth, email, senha)).user; }
    catch (e) { throw new Error(traduzErro(e)); }
  },

  async sair() { await signOut(auth); },

  async recuperarSenha(email) {
    try { await sendPasswordResetEmail(auth, email); }
    catch (e) { throw new Error(traduzErro(e)); }
  },

  async carregarProgresso() {
    if (!this.usuario) return null;
    const s = await getDoc(doc(db, 'jogadores', this.usuario.uid));
    return s.exists() ? s.data().progresso : null;
  },

  async salvarProgresso(progresso, resumo) {
    if (!this.usuario) return;
    const uid = this.usuario.uid;
    const nome = this.usuario.displayName || 'Jogador';
    try {
      await setDoc(doc(db, 'jogadores', uid), {
        nome: nome, email: this.usuario.email, ultimoAcesso: Date.now(),
        partidas: resumo.partidas, progresso: progresso
      }, { merge: true });
      await setDoc(doc(db, 'ranking', uid), {
        nome: nome, pontos: resumo.pontos, partidas: resumo.partidas, melhor: resumo.melhor
      });
    } catch (e) { console.warn('Falha ao salvar na nuvem', e); }
  },

  // Guarda o MELHOR resultado do jogador em uma categoria (modo + nível).
  // Só grava se for melhor do que o que já existe.
  async salvarMelhorNivel(modo, nivelId, resultado) {
    if (!this.usuario) return;
    const uid = this.usuario.uid;
    const categoria = modo + '_' + nivelId;
    const ref = doc(db, 'rankingNivel', categoria + '__' + uid);
    try {
      const atual = await getDoc(ref);
      if (atual.exists() && atual.data().pontos >= resultado.pontos) return;
      await setDoc(ref, {
        categoria: categoria, uid: uid, nome: this.usuario.displayName || 'Jogador',
        pontos: resultado.pontos, precisao: resultado.precisao, medio: resultado.medio, quando: Date.now()
      });
    } catch (e) { console.warn('Falha ao salvar o ranking do nível', e); }
  },

  // Todos os melhores resultados de todas as categorias
  async rankingPorNivel() {
    const snap = await getDocs(collection(db, 'rankingNivel'));
    return snap.docs.map(d => d.data());
  },

  async ranking() {
    const q = query(collection(db, 'ranking'), orderBy('pontos', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(d => Object.assign({ uid: d.id }, d.data()));
  },

  async listarJogadores() {
    const snap = await getDocs(collection(db, 'jogadores'));
    return snap.docs.map(d => Object.assign({ uid: d.id }, d.data()));
  },

  async removerJogador(uid) {
    await deleteDoc(doc(db, 'jogadores', uid));
    await deleteDoc(doc(db, 'ranking', uid));
    // apaga também os melhores resultados dele em cada categoria
    try {
      const snap = await getDocs(query(collection(db, 'rankingNivel'), where('uid', '==', uid)));
      for (const d of snap.docs) await deleteDoc(d.ref);
    } catch (e) { console.warn('Não consegui apagar o ranking por nível', e); }
  }
};

onAuthStateChanged(auth, function (user) {
  Nuvem.usuario = user;
  Nuvem.ehAdmin = !!user && !!user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  Nuvem.aoMudarLogin(user);
});

window.Nuvem = Nuvem;
window.dispatchEvent(new Event('nuvem-pronta'));