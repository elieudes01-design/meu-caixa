// Login (Google e e-mail) e sincronização dos dados com o Firebase
(function(){
  const CHAVES=['meuCaixa.tema','minhasDividas.v1','minhasDividas.gastos','minhasDividas.ganhos','minhasDividas.cartaoCompras','minhasDividas.cartao'];
  const $=id=>document.getElementById(id);
  const msg=(t,ok)=>{$('lMsg').textContent=t||'';$('lMsg').classList.toggle('ok',!!ok)};
  firebase.initializeApp(firebaseConfig);
  const auth=firebase.auth(),db=firebase.firestore();
  auth.languageCode='pt';
  let criando=false,docRef=null,iniciado=false,timer=null;

  const erros={'auth/invalid-email':'E-mail inválido.','auth/user-not-found':'E-mail não cadastrado.','auth/wrong-password':'Senha errada.',
    'auth/invalid-credential':'E-mail ou senha errados.','auth/email-already-in-use':'Esse e-mail já tem conta. Toque em Entrar.',
    'auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/popup-closed-by-user':'Login cancelado.',
    'auth/network-request-failed':'Sem internet. Tente de novo.','auth/too-many-requests':'Muitas tentativas. Espere um pouco.',
    'auth/unauthorized-domain':'Este site ainda não foi autorizado no Firebase (Authentication > Configurações > Domínios autorizados).'};
  const erro=e=>msg(erros[e.code]||('Não deu certo: '+(e.message||e.code)));

  $('lTroca').onclick=()=>{criando=!criando;$('lNome').hidden=!criando;$('lBtn').textContent=criando?'Criar conta':'Entrar';
    $('lTroca').textContent=criando?'Já tem conta? Entrar':'Não tem conta? Criar conta';$('lSub').textContent=criando?'Crie sua conta grátis':'Entre para ver suas contas';msg('')};
  $('fLogin').addEventListener('submit',async e=>{e.preventDefault();msg('Aguarde...',true);
    const em=$('lEmail').value.trim(),se=$('lSenha').value;
    try{if(criando){const c=await auth.createUserWithEmailAndPassword(em,se);const n=$('lNome').value.trim();if(n)await c.user.updateProfile({displayName:n})}
      else await auth.signInWithEmailAndPassword(em,se)}catch(err){erro(err)}});
  $('lGoogle').onclick=async()=>{msg('');const pr=new firebase.auth.GoogleAuthProvider();
    try{await auth.signInWithPopup(pr)}catch(err){
      if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/cancelled-popup-request'].includes(err.code))auth.signInWithRedirect(pr);else erro(err)}};
  $('lEsqueci').onclick=async()=>{const em=$('lEmail').value.trim();if(!em){msg('Digite seu e-mail acima e toque de novo em "Esqueci minha senha".');return}
    try{await auth.sendPasswordResetEmail(em);msg('Enviamos um link para '+em+' criar uma senha nova.',true)}catch(err){erro(err)}};
  $('btnSair').onclick=async()=>{CHAVES.forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});await auth.signOut();location.reload()};

  // toda vez que o app salvar, manda também para a nuvem
  const setOrig=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){setOrig.call(this,k,v);
    if(docRef&&CHAVES.includes(k)){clearTimeout(timer);timer=setTimeout(enviar,600)}};
  function enviar(){const dados={};CHAVES.forEach(k=>{const v=localStorage.getItem(k);if(v!=null)dados[k.replace(/\./g,'_')]=v});
    docRef.set({dados,atualizado:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}).catch(e=>console.log(e))}

  auth.onAuthStateChanged(async u=>{
    if(!u){$('login').hidden=false;fecharSplash();return}
    msg('Carregando suas contas...',true);
    docRef=db.collection('usuarios').doc(u.uid);
    try{const snap=await docRef.get();const d=snap.exists&&snap.data().dados||{};
      CHAVES.forEach(k=>{const v=d[k.replace(/\./g,'_')];if(k==='meuCaixa.tema'&&v){if(v==='padrao')delete document.documentElement.dataset.tema;else document.documentElement.dataset.tema=v}try{if(v!=null)setOrig.call(localStorage,k,v);else localStorage.removeItem(k)}catch(e){}});
    }catch(e){msg('Não consegui carregar da nuvem. Usando o que está neste aparelho.')}
    $('usrNome').textContent=(u.displayName?u.displayName+' · ':'')+(u.email||'');$('login').hidden=true;
    if(!iniciado){iniciado=true;iniciarApp()}
    fecharSplash();
  });
})();
