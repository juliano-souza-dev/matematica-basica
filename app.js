/* ============================================================================
   1. ESTADO GLOBAL, PERFIS (LOCALSTORAGE) E SINTETIZADOR DE ÁUDIO (WEB AUDIO)
   ============================================================================ */
const STORAGE_KEY = 'paifessor_learning_v1';

const defaultState={soundEnabled:true,stars:0,completed:{},foundationCompleted:{},lessonsPrepared:{}};
let appState=loadState();
let currentRoute='home';
function loadState(){
 try{
  const raw=localStorage.getItem(STORAGE_KEY)||localStorage.getItem('estacao_cpa_profiles_v1');
  if(!raw)return {...defaultState};
  const parsed=JSON.parse(raw),profiles=Object.values(parsed.profiles||{});
  const migrated={...defaultState,soundEnabled:parsed.soundEnabled!==undefined?parsed.soundEnabled:true,stars:Number(parsed.stars)||profiles.reduce((n,p)=>n+(Number(p.stars)||0),0),completed:parsed.completed||{},foundationCompleted:{...(parsed.foundationCompleted||{})},lessonsPrepared:parsed.lessonsPrepared||{}};
  profiles.forEach(p=>Object.entries(p.foundationCompleted||{}).forEach(([id,done])=>{if(done)migrated.foundationCompleted[id]=true;}));
  return migrated;
 }catch(error){return {...defaultState};}
}
function saveState(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(appState));}catch(error){}updateHeaderUI();}
function updateHeaderUI(){const el=document.getElementById('soundToggle');if(el)el.textContent=appState.soundEnabled?'🔊':'🔇';}
function toggleSound(){appState.soundEnabled=!appState.soundEnabled;saveState();if(appState.soundEnabled)playTone('click');}
function addStars(amount=1,message=null){appState.stars=(Number(appState.stars)||0)+amount;saveState();playTone('success');showToast(message||`Compreensão registrada! +${amount} ponto(s).`,'success');}

/* Web Audio API para sons suaves sem arquivos externos */
let audioCtx = null;
function playTone(type) {
  if (!appState.soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;

    if (type === 'click') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'borrow') {
      // Som de "batida na porta" / troca
      [392, 523.25].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.09, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.14);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.14);
      });
    } else if (type === 'success') {
      // Acorde alegre ascendente
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.09, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.25);
      });
    } else if (type === 'error') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(165, now + 0.22);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  } catch (e) {}
}

let toastTimer = null;
function showToast(msg, variant = 'info') {
  const box = document.getElementById('toastBox');
  const inner = document.getElementById('toastInner');
  inner.textContent = msg;
  inner.className = 'rounded-2xl px-4 py-3 shadow-lg border-2 font-bold text-sm text-center ';
  if (variant === 'success') {
    inner.className += 'bg-emerald-50 border-emerald-400 text-emerald-900';
  } else if (variant === 'error') {
    inner.className += 'bg-rose-50 border-rose-400 text-rose-900';
  } else if (variant === 'warn') {
    inner.className += 'bg-amber-50 border-amber-400 text-amber-900';
  } else {
    inner.className += 'bg-sky-50 border-sky-400 text-sky-900';
  }
  box.classList.remove('opacity-0', '-translate-y-3');
  box.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.classList.add('opacity-0', '-translate-y-3');
    box.classList.remove('opacity-100', 'translate-y-0');
  }, 2800);
}

/* Navegação */
function animateAppView() {
  const view = document.getElementById('appContainer');
  if (!view) return;
  view.classList.remove('view-transition');
  void view.offsetWidth;
  view.classList.add('view-transition');
}

function setActiveNav(route) {
  const routeChanged = currentRoute !== route;
  currentRoute = route;
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isMatch = btn.dataset.nav === route;
    btn.className = isMatch
      ? 'nav-btn flex flex-col items-center justify-center min-w-[54px] py-1 px-1.5 rounded-xl text-teal-700 bg-teal-50 font-bold transition'
      : 'nav-btn flex flex-col items-center justify-center min-w-[54px] py-1 px-1.5 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 transition';
  });
  if (routeChanged) {
    animateAppView();
    window.scrollTo(0, 0);
  }
}

function goHome() {
  playTone('click');
  setActiveNav('home');
  renderHome();
}

function openModule(mod) {
  playTone('click');
  setActiveNav(mod);
  if (mod === 'decimal') renderDecimalModule();
  if (mod === 'subtracao') renderSubtracaoModule();
  if (mod === 'multiplicacao') renderMultiplicacaoModule();
  if (mod === 'proporcao') renderProporcaoModule();
  if (mod === 'prefisica') renderPreFisicaModule();
  if (mod === 'geotempo') renderGeoTempoModule();
}

/* ============================================================================
   TELA INICIAL (HUB DOS 6 MÓDULOS)
   ============================================================================ */
function renderHome(){
 const modules=[
 ['foundations','🧠','Pensamento matemático','10 unidades para construir bases sólidas: padrões, quantidades, relações e problemas.','Fundamentos','mint'],
 ['decimal','🔟','Sistema decimal','Dezenas, unidades, agrupamentos, valor posicional e sequências.','Números','amber'],
 ['subtracao','↘','Subtração e reagrupamento','Compreender trocas entre ordens e validar o resultado pela operação inversa.','Operações','rose'],
 ['multiplicacao','✖','Multiplicação','Grupos iguais, dobro, triplo, tabuadas e propriedades.','Operações','violet'],
 ['proporcao','🧱','Proporção e relações','Barras, comparação multiplicativa, método unitário e regra de três.','Relações','teal'],
 ['prefisica','⚖','Equilíbrio e pré-álgebra','Igualdade, incógnitas, equilíbrio e raciocínio lógico.','Pensamento algébrico','blue'],
 ['geotempo','⏰','Tempo e geometria espacial','Relógio, duração, sólidos, propriedades e visualização espacial.','Espaço e medida','lime']];
 const done=Object.keys(appState.foundationCompleted||{}).filter(k=>appState.foundationCompleted[k]).length;
 const prepared=Object.keys(appState.lessonsPrepared||{}).filter(k=>appState.lessonsPrepared[k]).length;
 document.getElementById('appContainer').innerHTML=`
 <div class="paifessor-home">
  <section class="paifessor-welcome"><div><span class="paifessor-eyebrow">UM GUIA PARA ENSINAR EM CASA</span><h2>Você não precisa apenas saber a resposta.<br><em>Precisa saber como ensinar o caminho.</em></h2><p>Prepare suas aulas, experimente as explicações, conduza as descobertas e tenha atividades prontas para imprimir — com gabaritos comentados.</p><div class="paifessor-principles"><span>Concreto</span><b>→</b><span>Pictórico</span><b>→</b><span>Abstrato</span><b>→</b><span>Autonomia</span></div></div><div class="paifessor-welcome-art"><span>∑</span><i>●</i><b>＋</b><small>?</small></div></section>
  <section class="paifessor-stats"><div><strong>07</strong><span>trilhas de conteúdo</span></div><div><strong>10</strong><span>unidades fundamentais</span></div><div><strong>${prepared}</strong><span>aulas preparadas</span></div><div><strong>${done}/10</strong><span>unidades exploradas</span></div></section>
  <section class="paifessor-section-intro"><div><span class="paifessor-kicker">SUA BIBLIOTECA PEDAGÓGICA</span><h2>O que vamos ensinar?</h2></div><p>Abra um tema para receber o roteiro de ensino, demonstrações, atividades e respostas comentadas.</p></section>
  <section class="paifessor-module-grid">${modules.map(m=>`<button class="paifessor-module-card tone-${m[5]}" onclick="${m[0]==='foundations'?'openFoundations()':`openModule('${m[0]}')`}"><span class="paifessor-module-icon">${m[1]}</span><span class="paifessor-module-tag">${m[4]}</span><strong>${m[2]}</strong><p>${m[3]}</p><span class="paifessor-card-action">Preparar aula <b>↗</b></span></button>`).join('')}</section>
  <section class="paifessor-method"><div><span class="paifessor-kicker">A METODOLOGIA</span><h2>Da experiência à compreensão.</h2><p>O objetivo não é acelerar contas. É desenvolver crianças que observam, formulam hipóteses, justificam estratégias e transferem o que aprenderam para problemas novos.</p></div><div class="paifessor-method-steps"><article><b>01</b><strong>Concreto</strong><span>Manipular, comparar e experimentar.</span></article><article><b>02</b><strong>Pictórico</strong><span>Desenhar e representar relações.</span></article><article><b>03</b><strong>Abstrato</strong><span>Usar símbolos com significado.</span></article><article><b>04</b><strong>Transferência</strong><span>Explicar e resolver situações inéditas.</span></article></div></section>
 </div>`;
}
function openFoundations(){playTone('click');setActiveNav('home');renderFoundationsModule();}

function numeroPorExtenso(n) {
  if (n === 0) return 'zero';
  if (n === 100) return 'cem';
  const unidades = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const especiais = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const dezenas = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  if (n < 10) return unidades[n];
  if (n < 20) return especiais[n - 10];
  const d = Math.floor(n / 10);
  const u = n % 10;
  return u === 0 ? dezenas[d] : `${dezenas[d]} e ${unidades[u]}`;
}

function generateDecimalChallenge() {
  const presets = [35, 47, 64, 80, 18, 32, 45, 50, 29, 54, 73, 92];
  decState.targetNumber = presets[Math.floor(Math.random() * presets.length)];
  decState.challengeType = Math.random() > 0.45 ? 'build' : 'read';
  if (decState.challengeType === 'build') {
    decState.tens = 0;
    decState.units = 0;
  } else {
    decState.tens = Math.floor(decState.targetNumber / 10);
    decState.units = decState.targetNumber % 10;
  }
}

function generateSequenceChallenge() {
  const step = [2, 3, 5][Math.floor(Math.random() * 3)];
  const start = step * (Math.floor(Math.random() * 6) + 2);
  const seq = [];
  for (let i = 0; i < 6; i++) seq.push(start + i * step);
  const missingIdx = Math.floor(Math.random() * 3) + 2; // índice 2, 3 ou 4
  decState.seqData = {
    step,
    seq,
    missingIdx,
    answer: seq[missingIdx]
  };
}

function renderDecimalModule() {
  if (!decState.seqData) generateSequenceChallenge();
  const total = decState.tens * 10 + decState.units;

  let contentHTML = '';

  if (decState.subTab === 'lab') {
    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-amber-200 shadow-sm space-y-4 pop-in">
        <div class="bg-amber-50 rounded-2xl p-3 text-xs text-amber-950 border border-amber-200">
          <strong>Fábrica de Pacotinhos de 10:</strong> Cada barra dourada vale <strong>1 Dezena (10)</strong>. Cada cubinho azul vale <strong>1 Unidade (1)</strong>. Juntou 10 cubinhos? Troque por 1 barra!
        </div>

        <!-- Botões de manipulação concreta -->
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-amber-50/70 border-2 border-amber-300 rounded-2xl p-3 text-center">
            <div class="text-xs font-extrabold text-amber-900 uppercase">Barras de 10 (Dezena)</div>
            <div class="flex items-center justify-center gap-3 mt-2">
              <button onclick="modDecPieces('tens', -1)" class="w-11 h-11 rounded-xl bg-white border-2 border-amber-400 text-amber-900 font-black text-xl active:scale-90">−</button>
              <span class="text-2xl font-black text-amber-800 w-8">${decState.tens}</span>
              <button onclick="modDecPieces('tens', 1)" class="w-11 h-11 rounded-xl bg-amber-500 text-white font-black text-xl shadow active:scale-90">+</button>
            </div>
          </div>

          <div class="bg-sky-50/70 border-2 border-sky-300 rounded-2xl p-3 text-center">
            <div class="text-xs font-extrabold text-sky-900 uppercase">Cubinhos (Unidade)</div>
            <div class="flex items-center justify-center gap-3 mt-2">
              <button onclick="modDecPieces('units', -1)" class="w-11 h-11 rounded-xl bg-white border-2 border-sky-400 text-sky-900 font-black text-xl active:scale-90">−</button>
              <span class="text-2xl font-black text-sky-800 w-8">${decState.units}</span>
              <button onclick="modDecPieces('units', 1)" class="w-11 h-11 rounded-xl bg-sky-500 text-white font-black text-xl shadow active:scale-90">+</button>
            </div>
          </div>
        </div>

        ${decState.units >= 10 ? `
          <button onclick="tradeTenUnits()" class="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-sm shadow-md animate-bounce">
            ✨ Você tem ${decState.units} cubinhos! Clique para trocar 10 cubinhos por 1 Barra de Dezena!
          </button>
        ` : ''}

        <!-- Visualização Pictórica (Material Dourado) -->
        <div class="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 min-h-[145px] flex flex-wrap items-end justify-center gap-4">
          <div class="flex flex-wrap items-end gap-1.5">
            ${Array.from({ length: decState.tens }).map(() => `
              <div class="ten-bar pop-in">${'<span></span>'.repeat(10)}</div>
            `).join('') || '<span class="text-xs text-slate-400 italic">0 barras</span>'}
          </div>
          <div class="h-16 w-px bg-slate-300"></div>
          <div class="grid grid-cols-5 gap-1.5">
            ${Array.from({ length: decState.units }).map(() => `
              <div class="unit-cube pop-in"></div>
            `).join('') || '<span class="text-xs text-slate-400 italic col-span-5">0 cubinhos</span>'}
          </div>
        </div>

        <!-- Quadro Valor de Lugar D | U e Escrita por Extenso -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div class="border-2 border-slate-800 rounded-2xl overflow-hidden bg-white">
            <div class="grid grid-cols-2 text-center font-black text-sm border-b-2 border-slate-800">
              <div class="bg-amber-200 text-amber-950 py-1.5 border-r-2 border-slate-800">D (Dezenas)</div>
              <div class="bg-sky-200 text-sky-950 py-1.5">U (Unidades)</div>
            </div>
            <div class="grid grid-cols-2 text-center font-black text-3xl py-2">
              <div class="text-amber-700 border-r-2 border-slate-800">${decState.tens}</div>
              <div class="text-sky-700">${decState.units}</div>
            </div>
          </div>

          <div class="bg-teal-50 border-2 border-teal-200 rounded-2xl p-3 text-center">
            <div class="text-xs font-bold text-teal-700">Número formado: <strong class="text-xl text-teal-950">${total}</strong></div>
            <div class="text-sm font-extrabold text-teal-900 mt-1 capitalize">"${numeroPorExtenso(total)}"</div>
            <div class="text-[11px] text-teal-700 mt-0.5">${decState.tens * 10} + ${decState.units} = ${total}</div>
          </div>
        </div>

        <button onclick="resetDecLab()" class="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200">
          Limpar Mesa
        </button>
      </div>
    `;
  } else if (decState.subTab === 'challenge') {
    const isBuild = decState.challengeType === 'build';
    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-amber-200 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-extrabold text-xs">Lojinha das Fichas de 10 e 1</span>
          <button onclick="generateDecimalChallenge(); renderDecimalModule()" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700">
            🔄 Gerar Nova Conta
          </button>
        </div>

        ${isBuild ? `
          <div class="text-center bg-sky-50 rounded-2xl p-4 border-2 border-sky-200">
            <p class="text-sm font-bold text-sky-900">Monte o número abaixo usando fichas de 10 e de 1:</p>
            <div class="text-4xl font-black text-sky-950 my-1">${decState.targetNumber}</div>
            <p class="text-xs font-semibold text-sky-700 capitalize">(${numeroPorExtenso(decState.targetNumber)})</p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 text-center">
              <div class="text-xs font-extrabold text-amber-900">Moedas de 10 (D)</div>
              <div class="flex items-center justify-center gap-3 mt-2">
                <button onclick="modDecPieces('tens', -1)" class="w-11 h-11 rounded-xl bg-white border-2 border-amber-400 font-black text-xl">−</button>
                <span class="text-2xl font-black text-amber-800">${decState.tens}</span>
                <button onclick="modDecPieces('tens', 1)" class="w-11 h-11 rounded-xl bg-amber-500 text-white font-black text-xl">+</button>
              </div>
            </div>
            <div class="bg-sky-50 border-2 border-sky-300 rounded-2xl p-3 text-center">
              <div class="text-xs font-extrabold text-sky-900">Moedas de 1 (U)</div>
              <div class="flex items-center justify-center gap-3 mt-2">
                <button onclick="modDecPieces('units', -1)" class="w-11 h-11 rounded-xl bg-white border-2 border-sky-400 font-black text-xl">−</button>
                <span class="text-2xl font-black text-sky-800">${decState.units}</span>
                <button onclick="modDecPieces('units', 1)" class="w-11 h-11 rounded-xl bg-sky-500 text-white font-black text-xl">+</button>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap justify-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 min-h-[56px]">
            ${Array.from({ length: decState.tens }).map(() => `<span class="w-10 h-10 rounded-full bg-amber-400 border-2 border-amber-700 text-amber-950 font-black text-sm flex items-center justify-center shadow">10</span>`).join('')}
            ${Array.from({ length: decState.units }).map(() => `<span class="w-9 h-9 rounded-full bg-slate-200 border-2 border-slate-500 text-slate-800 font-black text-sm flex items-center justify-center shadow">1</span>`).join('')}
          </div>

          <button onclick="checkDecimalChallenge()" class="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base shadow active:scale-98">
            Conferir Minha Montagem ✅
          </button>
        ` : `
          <div class="text-center bg-amber-50 rounded-2xl p-4 border-2 border-amber-200">
            <p class="text-sm font-bold text-amber-950 mb-3">Observe as barras e cubinhos abaixo. Qual número está representado?</p>
            <div class="flex flex-wrap items-end justify-center gap-4 bg-white p-4 rounded-2xl border border-amber-200">
              <div class="flex gap-1.5">
                ${Array.from({ length: decState.tens }).map(() => `<div class="ten-bar">${'<span></span>'.repeat(10)}</div>`).join('')}
              </div>
              <div class="grid grid-cols-5 gap-1.5">
                ${Array.from({ length: decState.units }).map(() => `<div class="unit-cube"></div>`).join('')}
              </div>
            </div>
          </div>

          <div class="flex gap-2">
            <input id="decReadInput" type="number" inputmode="numeric" placeholder="Digite o número..."
              class="flex-1 text-center text-2xl font-black border-2 border-slate-300 rounded-2xl py-3 focus:outline-none focus:border-teal-500" />
            <button onclick="checkDecimalRead()" class="px-6 py-3 rounded-2xl bg-emerald-600 text-white font-black text-base shadow">
              Conferir
            </button>
          </div>
        `}
      </div>
    `;
  } else {
    // Sequências Numéricas (2 em 2, 3 em 3, 5 em 5)
    const { step, seq, missingIdx } = decState.seqData;
    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-amber-200 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-purple-100 text-purple-900 font-extrabold text-xs">Segredo: Aumentando de ${step} em ${step}</span>
          <button onclick="generateSequenceChallenge(); renderDecimalModule()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
            🔄 Nova Trilha
          </button>
        </div>

        <p class="text-sm font-bold text-slate-700">Descubra o número escondido na trilha numérica:</p>

        <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
          ${seq.map((num, idx) => idx === missingIdx ? `
            <div class="bg-amber-100 border-2 border-dashed border-amber-500 rounded-2xl py-3 font-black text-2xl text-amber-800">?</div>
          ` : `
            <div class="bg-slate-100 border-2 border-slate-200 rounded-2xl py-3 font-black text-xl text-slate-800">${num}</div>
          `).join('')}
        </div>

        <div class="flex gap-2">
          <input id="seqInput" type="number" inputmode="numeric" placeholder="Qual número falta?"
            class="flex-1 text-center text-2xl font-black border-2 border-slate-300 rounded-2xl py-3 focus:outline-none focus:border-purple-500" />
          <button onclick="checkSequence()" class="px-6 py-3 rounded-2xl bg-purple-600 text-white font-black text-base shadow">
            Conferir
          </button>
        </div>
      </div>
    `;
  }

  document.getElementById('appContainer').innerHTML = `
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-black text-slate-900">🔟 Sistema Decimal (D | U)</h2>
        <button onclick="goHome()" class="text-xs font-bold text-slate-500 hover:text-slate-800">← Voltar</button>
      </div>

      <!-- Sub-abas -->
      <div class="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
        <button onclick="decState.subTab='lab'; renderDecimalModule()" class="py-2 rounded-xl text-xs font-extrabold ${decState.subTab==='lab' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}">
          🧱 Laboratório
        </button>
        <button onclick="decState.subTab='challenge'; generateDecimalChallenge(); renderDecimalModule()" class="py-2 rounded-xl text-xs font-extrabold ${decState.subTab==='challenge' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}">
          🎯 Desafio Fichas
        </button>
        <button onclick="decState.subTab='seq'; generateSequenceChallenge(); renderDecimalModule()" class="py-2 rounded-xl text-xs font-extrabold ${decState.subTab==='seq' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}">
          🔢 Sequências
        </button>
      </div>

      ${contentHTML}
    </div>
  `;
}

function modDecPieces(type, delta) {
  playTone('click');
  if (type === 'tens') {
    decState.tens = Math.max(0, Math.min(9, decState.tens + delta));
  } else {
    decState.units = Math.max(0, Math.min(15, decState.units + delta));
  }
  renderDecimalModule();
}

function tradeTenUnits() {
  if (decState.units >= 10 && decState.tens < 9) {
    decState.units -= 10;
    decState.tens += 1;
    playTone('borrow');
    showToast('✨ Troca feita! 10 cubinhos viraram 1 Barra de Dezena!', 'success');
    renderDecimalModule();
  }
}

function resetDecLab() {
  decState.tens = 0;
  decState.units = 0;
  playTone('click');
  renderDecimalModule();
}

function checkDecimalChallenge() {
  const built = decState.tens * 10 + decState.units;
  const expectedT = Math.floor(decState.targetNumber / 10);
  const expectedU = decState.targetNumber % 10;
  if (decState.tens === expectedT && decState.units === expectedU) {
    addStars(1, `🎉 Perfeito! ${decState.targetNumber} = ${expectedT} dezenas e ${expectedU} unidades!`);
    setTimeout(() => {
      generateDecimalChallenge();
      renderDecimalModule();
    }, 1300);
  } else {
    playTone('error');
    showToast(`Ops! Você montou ${built}. Precisamos de ${decState.targetNumber} (${expectedT} de 10 e ${expectedU} de 1).`, 'error');
  }
}

function checkDecimalRead() {
  const val = parseInt(document.getElementById('decReadInput').value, 10);
  if (val === decState.targetNumber) {
    addStars(1, `🎉 Isso mesmo! O número é ${decState.targetNumber}!`);
    setTimeout(() => {
      generateDecimalChallenge();
      renderDecimalModule();
    }, 1200);
  } else {
    playTone('error');
    showToast(`Conte com calma: ${decState.tens} barras de 10 (${decState.tens * 10}) + ${decState.units} cubinhos.`, 'error');
  }
}

function checkSequence() {
  const val = parseInt(document.getElementById('seqInput').value, 10);
  if (val === decState.seqData.answer) {
    addStars(1, `🎉 Acertou! A sequência pula de ${decState.seqData.step} em ${decState.seqData.step}!`);
    setTimeout(() => {
      generateSequenceChallenge();
      renderDecimalModule();
    }, 1200);
  } else {
    playTone('error');
    showToast(`Dica: some +${decState.seqData.step} ao número anterior!`, 'warn');
  }
}

/* ============================================================================
   MÓDULO 2: SUBTRAÇÃO COM EMPRÉSTIMO ("BATER NA PORTA DO VIZINHO")
   ============================================================================ */
const subPresets1 = [
  { top: 42, bot: 17 },
  { top: 53, bot: 28 },
  { top: 34, bot: 18 },
  { top: 51, bot: 26 },
  { top: 42, bot: 15 },
  { top: 61, bot: 36 },
  { top: 73, bot: 45 }
];

const subPresets2 = [
  { top: 325, bot: 147 },
  { top: 614, bot: 327 },
  { top: 432, bot: 168 },
  { top: 523, bot: 256 },
  { top: 324, bot: 158 },
  { top: 413, bot: 247 },
  { top: 531, bot: 265 }
];

let subState = {
  level: 1, // 1 = 1 empréstimo (D|U), 2 = 2 empréstimos (C|D|U)
  presetIdx: 0,
  topC: 0,
  topD: 4,
  topU: 2,
  botC: 0,
  botD: 1,
  botU: 7,
  origC: 0,
  origD: 4,
  origU: 2,
  borrowedU: false,
  borrowedD: false,
  showHint: false,
  solved: false
};

function loadSubProblem(level, customPair = null) {
  subState.level = level;
  subState.borrowedU = false;
  subState.borrowedD = false;
  subState.showHint = false;
  subState.solved = false;

  let pair = customPair;
  if (!pair) {
    const list = level === 1 ? subPresets1 : subPresets2;
    pair = list[subState.presetIdx % list.length];
    subState.presetIdx++;
  }

  if (level === 1) {
    subState.origC = 0;
    subState.origD = Math.floor(pair.top / 10);
    subState.origU = pair.top % 10;
    subState.botC = 0;
    subState.botD = Math.floor(pair.bot / 10);
    subState.botU = pair.bot % 10;
  } else {
    subState.origC = Math.floor(pair.top / 100);
    subState.origD = Math.floor((pair.top % 100) / 10);
    subState.origU = pair.top % 10;
    subState.botC = Math.floor(pair.bot / 100);
    subState.botD = Math.floor((pair.bot % 100) / 10);
    subState.botU = pair.bot % 10;
  }
  subState.topC = subState.origC;
  subState.topD = subState.origD;
  subState.topU = subState.origU;
}

function generateRandomSub() {
  if (subState.level === 1) {
    const d1 = Math.floor(Math.random() * 6) + 3; // 3 a 8
    const d2 = Math.floor(Math.random() * (d1 - 1)) + 1;
    const u1 = Math.floor(Math.random() * 6) + 1; // 1 a 6
    const u2 = Math.floor(Math.random() * (9 - u1)) + u1 + 1; // garante u1 < u2
    loadSubProblem(1, { top: d1 * 10 + u1, bot: d2 * 10 + u2 });
  } else {
    const c1 = Math.floor(Math.random() * 5) + 4; // 4 a 8
    const c2 = Math.floor(Math.random() * (c1 - 1)) + 1;
    const d1 = Math.floor(Math.random() * 5) + 1; // 1 a 5
    const d2 = Math.floor(Math.random() * (9 - d1)) + d1 + 1; // garante d1 - 1 < d2
    const u1 = Math.floor(Math.random() * 6) + 1;
    const u2 = Math.floor(Math.random() * (9 - u1)) + u1 + 1;
    loadSubProblem(2, { top: c1 * 100 + d1 * 10 + u1, bot: c2 * 100 + d2 * 10 + u2 });
  }
  playTone('click');
  renderSubtracaoModule();
}

function borrowFromDezena() {
  if (subState.borrowedU) return;
  if (subState.topD <= 0) {
    playTone('error');
    showToast('A dezena está zerada! Peça emprestado para a Centena primeiro.', 'warn');
    return;
  }
  subState.topD -= 1;
  subState.topU += 10;
  subState.borrowedU = true;
  playTone('borrow');
  showToast(`🚪 Toc-toc! A dezena emprestou 1 (virou ${subState.topD}) e a unidade virou ${subState.topU}!`, 'info');
  renderSubtracaoModule();
}

function borrowFromCentena() {
  if (subState.borrowedD) return;
  if (subState.topC <= 0) return;
  subState.topC -= 1;
  subState.topD += 10;
  subState.borrowedD = true;
  playTone('borrow');
  showToast(`🚪 Toc-toc! A centena emprestou 1 (virou ${subState.topC}) e a dezena virou ${subState.topD}!`, 'info');
  renderSubtracaoModule();
}

function renderSubtracaoModule() {
  if (subState.origD === 4 && subState.origU === 2 && subState.presetIdx === 0) {
    loadSubProblem(subState.level);
  }

  const isL2 = subState.level === 2;
  const fullTop = isL2 ? (subState.origC * 100 + subState.origD * 10 + subState.origU) : (subState.origD * 10 + subState.origU);
  const fullBot = isL2 ? (subState.botC * 100 + subState.botD * 10 + subState.botU) : (subState.botD * 10 + subState.botU);
  const expectedDiff = fullTop - fullBot;

  document.getElementById('appContainer').innerHTML = `
    <div class="space-y-3 pop-in">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-black text-slate-900">🚪 Subtração com Empréstimo</h2>
        <button onclick="goHome()" class="text-xs font-bold text-slate-500 hover:text-slate-800">← Voltar</button>
      </div>

      <!-- Seletor de Nível -->
      <div class="grid grid-cols-2 gap-2 bg-slate-200/70 p-1 rounded-2xl">
        <button onclick="loadSubProblem(1); renderSubtracaoModule()" class="py-2 rounded-xl text-xs font-extrabold ${!isL2 ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600'}">
          Nível 1: 1 Empréstimo (D|U)
        </button>
        <button onclick="loadSubProblem(2); renderSubtracaoModule()" class="py-2 rounded-xl text-xs font-extrabold ${isL2 ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600'}">
          Nível 2: 2 Empréstimos (C|D|U)
        </button>
      </div>

      <div class="bg-white rounded-3xl p-4 border-2 border-rose-200 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold text-rose-700 bg-rose-50 px-3 py-1 rounded-full">
            Conta: ${fullTop} − ${fullBot}
          </span>
          <div class="flex gap-1.5">
            <button onclick="subState.showHint = !subState.showHint; renderSubtracaoModule()" class="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold">
              💡 Dica
            </button>
            <button onclick="generateRandomSub()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
              🔄 Nova Conta
            </button>
          </div>
        </div>

        ${subState.showHint ? `
          <div class="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-xs text-amber-950 space-y-1">
            <p><strong>1º Passo (Unidades):</strong> ${subState.origU} é menor que ${subState.botU}! Clique em <strong>"Pedir da Dezena"</strong> para bater na porta do vizinho.</p>
            ${isL2 ? `<p><strong>2º Passo (Dezenas):</strong> Depois que a dezena emprestar, ela fica menor que ${subState.botD}. Clique em <strong>"Pedir da Centena"</strong>!</p>` : ''}
          </div>
        ` : ''}

        <!-- Botões Interativos: Bater na Porta do Vizinho -->
        <div class="flex flex-wrap gap-2 justify-center">
          <button onclick="borrowFromDezena()" ${subState.borrowedU ? 'disabled' : ''}
            class="px-3.5 py-2.5 rounded-2xl font-extrabold text-xs shadow-sm transition active:scale-95 ${subState.borrowedU ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-600 text-white hover:bg-rose-700'}">
            ${subState.borrowedU ? '✅ Dezena já emprestou (+10 na U)' : '🚪 Bater na Dezena (Pedir Emprestado)'}
          </button>

          ${isL2 ? `
            <button onclick="borrowFromCentena()" ${subState.borrowedD ? 'disabled' : ''}
              class="px-3.5 py-2.5 rounded-2xl font-extrabold text-xs shadow-sm transition active:scale-95 ${subState.borrowedD ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-purple-600 text-white hover:bg-purple-700'}">
              ${subState.borrowedD ? '✅ Centena já emprestou (+10 na D)' : '🚪 Bater na Centena (2º Empréstimo)'}
            </button>
          ` : ''}
        </div>

        <!-- QUADRO VALOR DE LUGAR ARMADO -->
        <div class="max-w-xs mx-auto border-2 border-slate-800 rounded-2xl overflow-hidden bg-slate-50">
          <!-- Cabeçalho C | D | U -->
          <div class="grid ${isL2 ? 'grid-cols-3' : 'grid-cols-2'} text-center font-black text-sm border-b-2 border-slate-800">
            ${isL2 ? '<div class="bg-purple-200 text-purple-950 py-1.5 border-r-2 border-slate-800">C</div>' : ''}
            <div class="bg-amber-200 text-amber-950 py-1.5 border-r-2 border-slate-800">D</div>
            <div class="bg-sky-200 text-sky-950 py-1.5">U</div>
          </div>

          <!-- Linha de Reagrupamento (Números emprestados acima) -->
          <div class="grid ${isL2 ? 'grid-cols-3' : 'grid-cols-2'} text-center font-black text-lg bg-amber-50/60 min-h-[36px] items-center border-b border-dashed border-slate-300">
            ${isL2 ? `
              <div class="border-r-2 border-slate-800 text-purple-700">
                ${subState.borrowedD ? `<span class="pop-in inline-block px-2 rounded bg-purple-100">${subState.topC}</span>` : ''}
              </div>
            ` : ''}
            <div class="border-r-2 border-slate-800 text-amber-700">
              ${(subState.borrowedU || subState.borrowedD) ? `<span class="pop-in inline-block px-2 rounded bg-amber-100">${subState.topD}</span>` : ''}
            </div>
            <div class="text-sky-700">
              ${subState.borrowedU ? `<span class="pop-in inline-block px-2 rounded bg-sky-100">${subState.topU}</span>` : ''}
            </div>
          </div>

          <!-- Minuendo (Número de cima) -->
          <div class="grid ${isL2 ? 'grid-cols-3' : 'grid-cols-2'} text-center font-black text-3xl py-2 bg-white">
            ${isL2 ? `
              <div class="border-r-2 border-slate-800 ${subState.borrowedD ? 'line-through text-slate-400 text-xl' : 'text-slate-900'}">
                ${subState.origC}
              </div>
            ` : ''}
            <div class="border-r-2 border-slate-800 ${(subState.borrowedU || subState.borrowedD) ? 'line-through text-slate-400 text-xl' : 'text-slate-900'}">
              ${subState.origD}
            </div>
            <div class="${subState.borrowedU ? 'line-through text-slate-400 text-xl' : 'text-slate-900'}">
              ${subState.origU}
            </div>
          </div>

          <!-- Subtraendo (Número de baixo com sinal de -) -->
          <div class="grid ${isL2 ? 'grid-cols-3' : 'grid-cols-2'} text-center font-black text-3xl py-2 bg-white border-b-4 border-slate-900 relative">
            <span class="absolute left-2 top-1/2 -translate-y-1/2 text-rose-600 font-black text-2xl">−</span>
            ${isL2 ? `<div class="border-r-2 border-slate-800 text-slate-800">${subState.botC}</div>` : ''}
            <div class="border-r-2 border-slate-800 text-slate-800">${subState.botD}</div>
            <div class="text-slate-800">${subState.botU}</div>
          </div>

          <!-- Campos de Resposta por Coluna -->
          <div class="grid ${isL2 ? 'grid-cols-3' : 'grid-cols-2'} text-center bg-emerald-50/50">
            ${isL2 ? `
              <div class="border-r-2 border-slate-800 p-1.5">
                <input id="ansC" type="number" inputmode="numeric" maxlength="1" placeholder="?"
                  class="w-full text-center text-2xl font-black bg-white border-2 border-slate-300 rounded-xl py-1.5 focus:border-emerald-500 focus:outline-none" />
              </div>
            ` : ''}
            <div class="border-r-2 border-slate-800 p-1.5">
              <input id="ansD" type="number" inputmode="numeric" maxlength="1" placeholder="?"
                class="w-full text-center text-2xl font-black bg-white border-2 border-slate-300 rounded-xl py-1.5 focus:border-emerald-500 focus:outline-none" />
            </div>
            <div class="p-1.5">
              <input id="ansU" type="number" inputmode="numeric" maxlength="1" placeholder="?"
                class="w-full text-center text-2xl font-black bg-white border-2 border-slate-300 rounded-xl py-1.5 focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>
        </div>

        <button onclick="checkSubtracao()" class="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base shadow active:scale-98">
          Conferir Resultado e Prova Real ✅
        </button>

        ${subState.solved ? `
          <div class="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3 text-center pop-in">
            <div class="text-xs font-extrabold text-emerald-800 uppercase">Prova Real Conferida!</div>
            <div class="text-sm font-bold text-emerald-950 mt-0.5">
              ${expectedDiff} + ${fullBot} = <strong>${fullTop}</strong> ✨
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function checkSubtracao() {
  const isL2 = subState.level === 2;
  const uVal = parseInt(document.getElementById('ansU').value, 10);
  const dVal = parseInt(document.getElementById('ansD').value, 10);
  const cVal = isL2 ? parseInt(document.getElementById('ansC').value, 10) : 0;

  if (isNaN(uVal) || isNaN(dVal) || (isL2 && isNaN(cVal))) {
    playTone('error');
    showToast('Preencha todos os quadradinhos da resposta (começando pela Unidade)!', 'warn');
    return;
  }

  const fullTop = isL2 ? (subState.origC * 100 + subState.origD * 10 + subState.origU) : (subState.origD * 10 + subState.origU);
  const fullBot = isL2 ? (subState.botC * 100 + subState.botD * 10 + subState.botU) : (subState.botD * 10 + subState.botU);
  const expected = fullTop - fullBot;
  const userTotal = isL2 ? (cVal * 100 + dVal * 10 + uVal) : (dVal * 10 + uVal);

  if (userTotal === expected) {
    subState.solved = true;
    addStars(isL2 ? 2 : 1, `🎉 Excelente! ${fullTop} − ${fullBot} = ${expected}!`);
    renderSubtracaoModule();
  } else {
    playTone('error');
    if (!subState.borrowedU) {
      showToast('Lembre-se de clicar em "Bater na Dezena" para pedir emprestado primeiro!', 'warn');
    } else if (isL2 && !subState.borrowedD) {
      showToast('Agora clique em "Bater na Centena" para o 2º empréstimo!', 'warn');
    } else {
      showToast(`Quase lá! Confira cada coluna: Unidades (${subState.topU} − ${subState.botU}) e Dezenas (${subState.topD} − ${subState.botD}).`, 'error');
    }
  }
}

/* ============================================================================
   MÓDULO 3: MULTIPLICAÇÃO (PRATINHOS, SOMA -> VEZES, DOBRO E TRIPLO)
   ============================================================================ */
let multState = {
  subTab: 'plates', // 'plates', 'sum2mult', 'battle'
  groups: 3,
  itemsPerGroup: 4,
  challengeGroups: 3,
  challengeItems: 4,
  battleNum: 6,
  battleFactor: 3 // 2 = Dobro, 3 = Triplo, 4 = Quatro vezes
};

function generateSum2Mult() {
  const combos = [
    [2, 4], [2, 7], [2, 9], [3, 3], [3, 5], [3, 8],
    [4, 3], [4, 6], [4, 8], [4, 0], [3, 6], [4, 5]
  ];
  const pick = combos[Math.floor(Math.random() * combos.length)];
  multState.challengeGroups = pick[0];
  multState.challengeItems = pick[1];
}

function generateBattleCard() {
  multState.battleNum = Math.floor(Math.random() * 11); // 0 a 10
  multState.battleFactor = [2, 3, 4][Math.floor(Math.random() * 3)];
}

function renderMultiplicacaoModule() {
  let contentHTML = '';

  if (multState.subTab === 'plates') {
    const total = multState.groups * multState.itemsPerGroup;
    const sumTerms = Array.from({ length: multState.groups }).map(() => multState.itemsPerGroup).join(' + ');

    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-indigo-200 shadow-sm space-y-4 pop-in">
        <div class="bg-indigo-50 rounded-2xl p-3 text-xs text-indigo-950 border border-indigo-200">
          <strong>Multiplicar é somar grupos iguais!</strong> Escolha quantos pratinhos e quantas tampinhas vão em cada pratinho (teste também colocar <strong>0</strong> tampinhas!).
        </div>

        <!-- Controles de Grupos e Itens -->
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-purple-50 border-2 border-purple-200 rounded-2xl p-3 text-center">
            <div class="text-xs font-extrabold text-purple-900">Pratinhos (Grupos)</div>
            <div class="flex items-center justify-center gap-3 mt-2">
              <button onclick="multState.groups=Math.max(1, multState.groups-1); playTone('click'); renderMultiplicacaoModule()" class="w-10 h-10 rounded-xl bg-white border-2 border-purple-300 font-black text-xl">−</button>
              <span class="text-2xl font-black text-purple-800">${multState.groups}</span>
              <button onclick="multState.groups=Math.min(5, multState.groups+1); playTone('click'); renderMultiplicacaoModule()" class="w-10 h-10 rounded-xl bg-purple-600 text-white font-black text-xl">+</button>
            </div>
          </div>

          <div class="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-3 text-center">
            <div class="text-xs font-extrabold text-indigo-900">Tampinhas por Prato</div>
            <div class="flex items-center justify-center gap-3 mt-2">
              <button onclick="multState.itemsPerGroup=Math.max(0, multState.itemsPerGroup-1); playTone('click'); renderMultiplicacaoModule()" class="w-10 h-10 rounded-xl bg-white border-2 border-indigo-300 font-black text-xl">−</button>
              <span class="text-2xl font-black text-indigo-800">${multState.itemsPerGroup}</span>
              <button onclick="multState.itemsPerGroup=Math.min(10, multState.itemsPerGroup+1); playTone('click'); renderMultiplicacaoModule()" class="w-10 h-10 rounded-xl bg-indigo-600 text-white font-black text-xl">+</button>
            </div>
          </div>
        </div>

        <!-- Visualização dos Pratinhos -->
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-200">
          ${Array.from({ length: multState.groups }).map((_, idx) => `
            <div class="bg-white border-2 border-indigo-300 rounded-2xl p-2.5 text-center shadow-sm pop-in">
              <div class="text-[10px] font-bold text-slate-400 mb-1">Pratinho ${idx + 1}</div>
              <div class="min-h-[44px] flex flex-wrap items-center justify-center gap-1">
                ${multState.itemsPerGroup === 0
                  ? '<span class="text-xs font-bold text-slate-400 italic">Vazio (0)</span>'
                  : Array.from({ length: multState.itemsPerGroup }).map(() => `<span class="text-lg leading-none">🔴</span>`).join('')}
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Tradução Pictórico -> Abstrato -->
        <div class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl p-4 text-center space-y-1 shadow">
          <div class="text-xs font-semibold opacity-90">Como Adição de Parcelas Iguais:</div>
          <div class="text-lg font-extrabold">${sumTerms} = ${total}</div>
          <div class="h-px bg-white/25 my-1"></div>
          <div class="text-xs font-semibold opacity-90">Como Multiplicação (${multState.groups} grupos de ${multState.itemsPerGroup}):</div>
          <div class="text-3xl font-black">${multState.groups} × ${multState.itemsPerGroup} = ${total}</div>
        </div>
      </div>
    `;
  } else if (multState.subTab === 'sum2mult') {
    const g = multState.challengeGroups;
    const it = multState.challengeItems;
    const sumStr = Array.from({ length: g }).map(() => it).join(' + ');

    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-indigo-200 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 font-extrabold text-xs">Soma → Multiplicação</span>
          <button onclick="generateSum2Mult(); renderMultiplicacaoModule()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
            🔄 Nova Conta
          </button>
        </div>

        <div class="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-4 text-center">
          <p class="text-xs font-bold text-indigo-800 mb-1">Transforme esta soma comprida em multiplicação:</p>
          <div class="text-3xl font-black text-indigo-950">${sumStr}</div>
        </div>

        <div class="flex items-center justify-center gap-2 text-2xl font-black">
          <input id="mGroups" type="number" inputmode="numeric" placeholder="?" class="w-16 text-center border-2 border-slate-300 rounded-2xl py-2.5 focus:border-indigo-500 focus:outline-none" />
          <span class="text-indigo-600">×</span>
          <input id="mItems" type="number" inputmode="numeric" placeholder="?" class="w-16 text-center border-2 border-slate-300 rounded-2xl py-2.5 focus:border-indigo-500 focus:outline-none" />
          <span class="text-slate-600">=</span>
          <input id="mTotal" type="number" inputmode="numeric" placeholder="?" class="w-20 text-center border-2 border-slate-300 rounded-2xl py-2.5 focus:border-indigo-500 focus:outline-none" />
        </div>

        <p class="text-center text-xs text-slate-500">Dica: Quantas vezes o número aparece? × Qual número se repete?</p>

        <button onclick="checkSum2Mult()" class="w-full py-3.5 rounded-2xl bg-indigo-600 text-white font-black text-base shadow">
          Conferir ✅
        </button>
      </div>
    `;
  } else {
    // Batalha do Dobro e Triplo
    const fLabel = multState.battleFactor === 2 ? 'DOBRO (× 2)' : multState.battleFactor === 3 ? 'TRIPLO (× 3)' : 'QUATRO VEZES (× 4)';
    const sumHint = Array.from({ length: multState.battleFactor }).map(() => multState.battleNum).join(' + ');

    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-indigo-200 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-purple-100 text-purple-900 font-extrabold text-xs">Batalha das Cartas</span>
          <button onclick="generateBattleCard(); renderMultiplicacaoModule()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
            🃏 Sortear Cartas
          </button>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="bg-gradient-to-br from-amber-100 to-amber-200 border-2 border-amber-400 rounded-3xl p-4 text-center shadow-sm">
            <div class="text-[11px] font-extrabold text-amber-900 uppercase">Carta Numérica</div>
            <div class="text-5xl font-black text-amber-950 my-2">${multState.battleNum}</div>
          </div>
          <div class="bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-3xl p-4 text-center shadow-sm flex flex-col justify-center">
            <div class="text-[11px] font-bold uppercase opacity-85">Ficha de Comando</div>
            <div class="text-xl sm:text-2xl font-black my-2">${fLabel}</div>
          </div>
        </div>

        <div class="bg-slate-50 rounded-2xl p-3 text-center border border-slate-200">
          <span class="text-xs font-bold text-slate-600">Soma correspondente: </span>
          <strong class="text-base text-indigo-900">${sumHint}</strong>
        </div>

        <div class="flex gap-2">
          <input id="battleInput" type="number" inputmode="numeric" placeholder="Resultado..."
            class="flex-1 text-center text-2xl font-black border-2 border-slate-300 rounded-2xl py-3 focus:outline-none focus:border-purple-500" />
          <button onclick="checkBattle()" class="px-6 py-3 rounded-2xl bg-emerald-600 text-white font-black text-base shadow">
            Ganhar Carta!
          </button>
        </div>
      </div>
    `;
  }

  document.getElementById('appContainer').innerHTML = `
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-black text-slate-900">✖️ Multiplicação (CPA)</h2>
        <button onclick="goHome()" class="text-xs font-bold text-slate-500 hover:text-slate-800">← Voltar</button>
      </div>

      <div class="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
        <button onclick="multState.subTab='plates'; renderMultiplicacaoModule()" class="py-2 rounded-xl text-xs font-extrabold ${multState.subTab==='plates' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}">
          🍽️ Pratinhos
        </button>
        <button onclick="multState.subTab='sum2mult'; generateSum2Mult(); renderMultiplicacaoModule()" class="py-2 rounded-xl text-xs font-extrabold ${multState.subTab==='sum2mult' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}">
          ➕→✖️ Treino
        </button>
        <button onclick="multState.subTab='battle'; generateBattleCard(); renderMultiplicacaoModule()" class="py-2 rounded-xl text-xs font-extrabold ${multState.subTab==='battle' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}">
          🃏 Dobro/Triplo
        </button>
      </div>

      ${contentHTML}
    </div>
  `;
}

function checkSum2Mult() {
  const g = parseInt(document.getElementById('mGroups').value, 10);
  const it = parseInt(document.getElementById('mItems').value, 10);
  const tot = parseInt(document.getElementById('mTotal').value, 10);
  const expectedTot = multState.challengeGroups * multState.challengeItems;

  if (g === multState.challengeGroups && it === multState.challengeItems && tot === expectedTot) {
    addStars(1, `🎉 Isso! ${multState.challengeGroups} × ${multState.challengeItems} = ${expectedTot}!`);
    setTimeout(() => {
      generateSum2Mult();
      renderMultiplicacaoModule();
    }, 1200);
  } else {
    playTone('error');
    showToast(`Observe: o número ${multState.challengeItems} aparece ${multState.challengeGroups} vezes (${multState.challengeGroups} × ${multState.challengeItems}).`, 'error');
  }
}

function checkBattle() {
  const val = parseInt(document.getElementById('battleInput').value, 10);
  const expected = multState.battleNum * multState.battleFactor;
  if (val === expected) {
    addStars(1, `🎉 Carta conquistada! ${multState.battleFactor} × ${multState.battleNum} = ${expected}!`);
    setTimeout(() => {
      generateBattleCard();
      renderMultiplicacaoModule();
    }, 1200);
  } else {
    playTone('error');
    showToast(`Tente somar as parcelas: ${Array.from({ length: multState.battleFactor }).map(() => multState.battleNum).join(' + ')}`, 'warn');
  }
}

/* ============================================================================
   MÓDULO 4: PROPORÇÃO & REGRA DE 3 (MODELAGEM DE BARRAS DE SINGAPURA)
   ============================================================================ */
const barProblems = [
  {
    title: 'As Caixas de Suco',
    level: 'Nível 1 • Aquecimento',
    story: 'Mamãe comprou <strong>3 caixinhas de suco</strong> iguais e pagou <strong>12 reais</strong> no total. Se ela quiser comprar <strong>5 caixinhas</strong> iguais a essas, quanto vai pagar?',
    givenBlocks: 3,
    givenTotal: 12,
    unitLabel: 'reais por caixinha',
    targetBlocks: 5,
    targetTotal: 20,
    finalUnit: 'reais',
    inverse: false
  },
  {
    title: 'A Coleção de Carrinhos',
    level: 'Nível 1 • Aquecimento',
    story: 'Em <strong>2 caixas</strong> iguais cabem <strong>8 carrinhos</strong> no total. Se organizarmos <strong>5 caixas</strong> iguais a essas, quantos carrinhos teremos ao todo?',
    givenBlocks: 2,
    givenTotal: 8,
    unitLabel: 'carrinhos por caixa',
    targetBlocks: 5,
    targetTotal: 20,
    finalUnit: 'carrinhos',
    inverse: false
  },
  {
    title: 'A Receita de Panquecas',
    level: 'Nível 1 • Aquecimento',
    story: 'Para fazer <strong>3 receitas</strong> de panquecas, papai usa <strong>6 ovos</strong> no total. Se ele quiser fazer <strong>5 receitas</strong> iguais, de quantos ovos vai precisar?',
    givenBlocks: 3,
    givenTotal: 6,
    unitLabel: 'ovos por receita',
    targetBlocks: 5,
    targetTotal: 10,
    finalUnit: 'ovos',
    inverse: false
  },
  {
    title: 'Os Passos do Robô',
    level: 'Nível 1 • Aquecimento',
    story: 'Um robô de brinquedo dá <strong>12 passos</strong> a cada <strong>3 segundos</strong>. Quantos passos ele dará em <strong>4 segundos</strong> mantendo o mesmo ritmo?',
    givenBlocks: 3,
    givenTotal: 12,
    unitLabel: 'passos por segundo',
    targetBlocks: 4,
    targetTotal: 16,
    finalUnit: 'passos',
    inverse: false
  },
  {
    title: 'Os Pacotes de Figurinhas',
    level: 'Nível 2 • Intermediário',
    story: 'Mamãe comprou <strong>4 pacotinhos</strong> de figurinhas e vieram <strong>20 figurinhas</strong> no total. Se ela comprar <strong>6 pacotinhos</strong> iguais, quantas figurinhas vai conseguir?',
    givenBlocks: 4,
    givenTotal: 20,
    unitLabel: 'figurinhas por pacote',
    targetBlocks: 6,
    targetTotal: 30,
    finalUnit: 'figurinhas',
    inverse: false
  },
  {
    title: 'A Receita de Bolo de Cenoura',
    level: 'Nível 2 • Intermediário',
    story: 'Para fazer <strong>2 bolos</strong> de cenoura, a receita pede <strong>6 cenouras</strong>. Se quisermos preparar <strong>5 bolos</strong> iguais para uma festa, de quantas cenouras vamos precisar?',
    givenBlocks: 2,
    givenTotal: 6,
    unitLabel: 'cenouras por bolo',
    targetBlocks: 5,
    targetTotal: 15,
    finalUnit: 'cenouras',
    inverse: false
  },
  {
    title: 'A Economia do Cofrinho',
    level: 'Nível 2 • Intermediário',
    story: 'A cada <strong>3 semanas</strong>, Alana consegue guardar <strong>15 reais</strong> no seu cofrinho. Mantendo essa mesma economia, quanto dinheiro ela terá guardado ao final de <strong>7 semanas</strong>?',
    givenBlocks: 3,
    givenTotal: 15,
    unitLabel: 'reais por semana',
    targetBlocks: 7,
    targetTotal: 35,
    finalUnit: 'reais',
    inverse: false
  },
  {
    title: 'Os Vasos de Girassóis',
    level: 'Nível 2 • Intermediário',
    story: 'Para plantar <strong>4 vasos</strong> de girassóis, a jardineira usou <strong>24 sementes</strong> divididas igualmente. Quantas sementes ela vai precisar para plantar <strong>6 vasos</strong> iguais?',
    givenBlocks: 4,
    givenTotal: 24,
    unitLabel: 'sementes por vaso',
    targetBlocks: 6,
    targetTotal: 36,
    finalUnit: 'sementes',
    inverse: false
  },
  {
    title: 'A Viagem de Carro',
    level: 'Nível 3 • Desafio',
    story: 'Um carro percorre <strong>10 quilômetros</strong> usando <strong>2 litros</strong> de combustível. Se colocarmos <strong>7 litros</strong> de combustível no tanque, quantos quilômetros ele vai percorrer?',
    givenBlocks: 2,
    givenTotal: 10,
    unitLabel: 'km por litro',
    targetBlocks: 7,
    targetTotal: 35,
    finalUnit: 'km',
    inverse: false
  },
  {
    title: 'O Desafio dos Adesivos (Inverso)',
    level: 'Nível 3 • Investigação Inversa',
    story: 'Sabemos que <strong>3 cartelas</strong> iguais têm juntas <strong>18 adesivos</strong>. Se Thais precisa de <strong>30 adesivos</strong> para decorar seu caderno, de <strong>quantas cartelas</strong> (bloquinhos) ela vai precisar?',
    givenBlocks: 3,
    givenTotal: 18,
    unitLabel: 'adesivos por cartela',
    targetBlocks: 5,
    targetTotal: 30,
    finalUnit: 'cartelas',
    inverse: true
  }
];

let propState = {
  idx: 0,
  unitSolved: false,
  finalSolved: false
};

function selectPropProblem(newIdx) {
  propState.idx = newIdx;
  propState.unitSolved = false;
  propState.finalSolved = false;
  playTone('click');
  renderProporcaoModule();
}

function generateCustomBarProblem() {
  const scenarios = [
    { title: 'Caixas de Bombons', g: 3, u: 5, t: 4, unit: 'bombons', container: 'caixas' },
    { title: 'Estojos de Lápis', g: 2, u: 6, t: 5, unit: 'lápis', container: 'estojos' },
    { title: 'Saquinhos de Balas', g: 4, u: 4, t: 7, unit: 'balas', container: 'saquinhos' },
    { title: 'Potes de Biscoitos', g: 3, u: 7, t: 5, unit: 'biscoitos', container: 'potes' }
  ];
  const s = scenarios[Math.floor(Math.random() * scenarios.length)];
  const custom = {
    title: `${s.title} (Extra)`,
    level: 'Prática Infinita',
    story: `Em <strong>${s.g} ${s.container}</strong> iguais há <strong>${s.g * s.u} ${s.unit}</strong> no total. Quantos ${s.unit} teremos em <strong>${s.t} ${s.container}</strong> iguais?`,
    givenBlocks: s.g,
    givenTotal: s.g * s.u,
    unitLabel: `${s.unit} por unidade`,
    targetBlocks: s.t,
    targetTotal: s.t * s.u,
    finalUnit: s.unit,
    inverse: false
  };
  barProblems.push(custom);
  selectPropProblem(barProblems.length - 1);
}

function renderProporcaoModule() {
  const prob = barProblems[propState.idx];
  const unitValue = prob.givenTotal / prob.givenBlocks;

  document.getElementById('appContainer').innerHTML = `
    <div class="space-y-3 pop-in">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-black text-slate-900">🧱 Modelagem de Barras</h2>
        <button onclick="goHome()" class="text-xs font-bold text-slate-500 hover:text-slate-800">← Voltar</button>
      </div>

      <!-- Seletor de Problemas -->
      <div class="flex gap-2">
        <select onchange="selectPropProblem(parseInt(this.value, 10))"
          class="flex-1 bg-white border-2 border-teal-200 rounded-2xl px-3 py-2.5 text-xs sm:text-sm font-extrabold text-slate-800 focus:outline-none focus:border-teal-500">
          ${barProblems.map((p, i) => `
            <option value="${i}" ${i === propState.idx ? 'selected' : ''}>#${i + 1} • ${p.title}</option>
          `).join('')}
        </select>
        <button onclick="generateCustomBarProblem()" class="px-3 py-2 rounded-2xl bg-teal-600 text-white font-extrabold text-xs shrink-0 shadow-sm">
          + Novo
        </button>
      </div>

      <!-- Card do Problema -->
      <div class="bg-white rounded-3xl p-4 border-2 border-teal-200 shadow-sm space-y-4">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[11px] uppercase">${prob.level}</span>
          <h3 class="text-base font-black text-slate-900 mt-1">${prob.title}</h3>
          <p class="text-sm text-slate-700 mt-1.5 leading-relaxed bg-teal-50/70 p-3 rounded-2xl border border-teal-100">${prob.story}</p>
        </div>

        <!-- PASSO 1: Desenho da Primeira Pista -->
        <div class="border-2 border-slate-200 rounded-2xl p-3 bg-slate-50/70">
          <div class="text-xs font-extrabold text-slate-600 uppercase mb-2">
            Passo 1 • Primeira Pista (${prob.givenBlocks} bloquinhos iguais = ${prob.givenTotal})
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${Array.from({ length: prob.givenBlocks }).map(() => `
              <div class="min-w-[44px] h-11 px-2 rounded-xl border-2 font-black text-base flex items-center justify-center transition ${propState.unitSolved ? 'bg-teal-500 border-teal-700 text-white pop-in' : 'bg-white border-teal-400 text-teal-700'}">
                ${propState.unitSolved ? unitValue : '?'}
              </div>
            `).join('')}
            <span class="font-black text-slate-700 text-base ml-1">= ${prob.givenTotal}</span>
          </div>
        </div>

        <!-- PASSO 2: Método Unitário (Descobrir 1 bloquinho) -->
        <div class="border-2 ${propState.unitSolved ? 'border-emerald-300 bg-emerald-50/40' : 'border-amber-300 bg-amber-50/50'} rounded-2xl p-3 space-y-2">
          <div class="text-xs font-extrabold text-slate-800 uppercase">
            Passo 2 • O Segredo: Quanto vale 1 bloquinho?
          </div>
          <p class="text-xs text-slate-600">Divida o total pelos bloquinhos: <strong>${prob.givenTotal} ÷ ${prob.givenBlocks}</strong></p>

          ${!propState.unitSolved ? `
            <div class="flex gap-2 items-center">
              <input id="unitInput" type="number" inputmode="numeric" placeholder="Valor de 1..."
                class="flex-1 text-center text-xl font-black bg-white border-2 border-amber-400 rounded-xl py-2 focus:outline-none focus:border-teal-600" />
              <button onclick="checkUnitStep()" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm shadow">
                Preencher Barras
              </button>
            </div>
          ` : `
            <div class="text-sm font-extrabold text-emerald-800 flex items-center gap-1.5 pop-in">
              ✅ Cada bloquinho vale <strong>${unitValue}</strong> (${prob.unitLabel})!
            </div>
          `}
        </div>

        <!-- PASSO 3: Desenho da Pergunta (Aparece após resolver o Passo 2) -->
        ${propState.unitSolved ? `
          <div class="border-2 border-teal-400 rounded-2xl p-3 bg-teal-50/60 space-y-3 pop-in">
            <div class="text-xs font-extrabold text-teal-950 uppercase">
              Passo 3 • ${prob.inverse ? `Quantos bloquinhos de ${unitValue} somam ${prob.targetTotal}?` : `Desenhando os ${prob.targetBlocks} bloquinhos da pergunta:`}
            </div>

            ${!prob.inverse ? `
              <div class="flex flex-wrap items-center gap-1.5">
                ${Array.from({ length: prob.targetBlocks }).map(() => `
                  <div class="min-w-[44px] h-11 px-2 rounded-xl bg-teal-600 border-2 border-teal-800 text-white font-black text-base flex items-center justify-center shadow-sm pop-in">
                    ${unitValue}
                  </div>
                `).join('')}
                <span class="font-black text-teal-950 text-base ml-1">= ?</span>
              </div>
              <p class="text-xs text-teal-800">Calcule: <strong>${prob.targetBlocks} × ${unitValue}</strong> (ou some todos os bloquinhos!)</p>
            ` : `
              <div class="flex flex-wrap items-center gap-1.5">
                ${Array.from({ length: prob.finalSolved ? prob.targetBlocks : 2 }).map(() => `
                  <div class="min-w-[44px] h-11 px-2 rounded-xl bg-teal-600 border-2 border-teal-800 text-white font-black text-base flex items-center justify-center">
                    ${unitValue}
                  </div>
                `).join('')}
                ${!prob.finalSolved ? '<span class="px-2 py-2 rounded-xl border-2 border-dashed border-teal-500 text-teal-800 font-black text-xs">+ ... = ' + prob.targetTotal + '</span>' : `<span class="font-black text-teal-950 text-base ml-1">= ${prob.targetTotal}</span>`}
              </div>
              <p class="text-xs text-teal-800">Calcule: <strong>${prob.targetTotal} ÷ ${unitValue}</strong> bloquinhos!</p>
            `}

            ${!probState.finalSolved ? `
              <div class="flex gap-2">
                <input id="finalBarInput" type="number" inputmode="numeric" placeholder="Resposta (${prob.finalUnit})..."
                  class="flex-1 text-center text-xl font-black bg-white border-2 border-teal-500 rounded-xl py-2.5 focus:outline-none" />
                <button onclick="checkFinalBarStep()" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-sm shadow">
                  Conferir ✅
                </button>
              </div>
            ` : `
              <div class="bg-emerald-600 text-white rounded-2xl p-3 text-center font-black text-base shadow pop-in">
                🏆 Resposta Final: ${prob.inverse ? prob.targetBlocks : prob.targetTotal} ${prob.finalUnit}!
              </div>
              <button onclick="selectPropProblem((propState.idx + 1) % barProblems.length)" class="w-full py-3 rounded-2xl bg-slate-900 text-white font-extrabold text-sm">
                Próximo Desafio →
              </button>
            `}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function checkUnitStep() {
  const prob = barProblems[propState.idx];
  const expectedUnit = prob.givenTotal / prob.givenBlocks;
  const val = parseInt(document.getElementById('unitInput').value, 10);
  if (val === expectedUnit) {
    propState.unitSolved = true;
    playTone('borrow');
    showToast(`Isso! ${prob.givenTotal} ÷ ${prob.givenBlocks} = ${expectedUnit} em cada bloquinho!`, 'success');
    renderProporcaoModule();
  } else {
    playTone('error');
    showToast(`Tente dividir ${prob.givenTotal} em ${prob.givenBlocks} partes iguais!`, 'error');
  }
}

function checkFinalBarStep() {
  const prob = barProblems[propState.idx];
  const expected = prob.inverse ? prob.targetBlocks : prob.targetTotal;
  const val = parseInt(document.getElementById('finalBarInput').value, 10);
  if (val === expected) {
    propState.finalSolved = true;
    addStars(2, `🎉 Problema resolvido com Modelagem de Barras! +2 estrelas!`);
    renderProporcaoModule();
  } else {
    playTone('error');
    const unitVal = prob.givenTotal / prob.givenBlocks;
    showToast(prob.inverse
      ? `Conte quantas vezes o ${unitVal} cabe dentro de ${prob.targetTotal}!`
      : `Some ou multiplique: ${prob.targetBlocks} bloquinhos de ${unitVal}!`, 'error');
  }
}

/* ============================================================================
   MÓDULO 5: PRÉ-FÍSICA & BALANÇA ALGÉBRICA + ROBÔ CAMINHANTE
   ============================================================================ */
const balancePresets = [
  { leftText: '8 + 4', leftBase: 12, rightPrefix: '10 + ', rightFixed: 10, targetX: 2, hint: 'De um lado temos 8 + 4 = 12. Quanto falta no 10 para equilibrar?' },
  { leftText: '3 × 4', leftBase: 12, rightPrefix: '6 + ', rightFixed: 6, targetX: 6, hint: '3 × 4 vale 12. Do outro lado já temos 6. Quanto falta?' },
  { leftText: '20 − 5', leftBase: 15, rightPrefix: '10 + ', rightFixed: 10, targetX: 5, hint: '20 − 5 é 15. Quanto somamos ao 10 para chegar em 15?' },
  { leftText: '10 kg', leftBase: 10, rightPrefix: '2 caixas de ', rightFixed: 0, multiplier: 2, targetX: 5, hint: 'Duas caixas iguais pesam juntas 10 kg. Quanto pesa cada caixa?' },
  { leftText: '9 + 6', leftBase: 15, rightPrefix: '8 + ', rightFixed: 8, targetX: 7, hint: '9 + 6 = 15. Quanto falta no 8 para ficar igual a 15?' }
];

let preFisicaState = {
  subTab: 'balance', // 'balance' ou 'robot'
  bIdx: 0,
  testVal: 0,
  robotRate: 3, // passos por segundo
  robotTargetSec: 4,
  robotInverseSteps: 15
};

function generateRobotChallenge() {
  preFisicaState.robotRate = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
  preFisicaState.robotTargetSec = [3, 4, 6, 10][Math.floor(Math.random() * 4)];
  const invMult = [4, 5, 7][Math.floor(Math.random() * 3)];
  preFisicaState.robotInverseSteps = preFisicaState.robotRate * invMult;
}

function renderPreFisicaModule() {
  let contentHTML = '';

  if (preFisicaState.subTab === 'balance') {
    const b = balancePresets[preFisicaState.bIdx];
    const rightTotal = b.multiplier ? (b.multiplier * preFisicaState.testVal) : (b.rightFixed + preFisicaState.testVal);
    const diff = b.leftBase - rightTotal; // >0 esquerda mais pesada, <0 direita mais pesada
    const angle = Math.max(-14, Math.min(14, -diff * 2.2));
    const isBalanced = diff === 0;

    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-cyan-200 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-cyan-100 text-cyan-900 font-extrabold text-xs">O sinal "=" significa EQUILÍBRIO</span>
          <button onclick="preFisicaState.bIdx=(preFisicaState.bIdx+1)%balancePresets.length; preFisicaState.testVal=0; playTone('click'); renderPreFisicaModule()"
            class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
            🔄 Próxima Balança
          </button>
        </div>

        <p class="text-xs text-slate-600">${b.hint}</p>

        <!-- Gangorra / Balança Visual -->
        <div class="bg-slate-50 rounded-3xl p-5 border border-slate-200 relative overflow-hidden">
          <div class="text-center mb-4">
            <span class="px-3 py-1 rounded-full text-xs font-black ${isBalanced ? 'bg-emerald-500 text-white' : 'bg-amber-100 text-amber-900'}">
              ${isBalanced ? '⚖️ EQUILIBRADA! Os dois lados pesam ' + b.leftBase + '!' : (diff > 0 ? '⬅️ Esquerda mais pesada (' + b.leftBase + ' > ' + rightTotal + ')' : '➡️ Direita mais pesada (' + b.leftBase + ' < ' + rightTotal + ')')}
            </span>
          </div>

          <!-- Travessão inclinável -->
          <div class="balance-beam flex items-end justify-between px-2 sm:px-6 pt-4 pb-1 border-b-8 ${isBalanced ? 'border-emerald-500' : 'border-slate-700'} rounded-full"
            style="transform: rotate(${angle}deg);">
            <!-- Prato Esquerdo -->
            <div class="bg-cyan-600 text-white rounded-2xl px-3 py-2.5 text-center shadow-md min-w-[105px]">
              <div class="text-[10px] uppercase opacity-80 font-bold">Lado A</div>
              <div class="text-lg font-black">${b.leftText}</div>
              <div class="text-xs font-bold bg-cyan-800/50 rounded-lg mt-1 py-0.5">Peso: ${b.leftBase}</div>
            </div>

            <div class="text-2xl font-black ${isBalanced ? 'text-emerald-600' : 'text-slate-400'} mb-2">=</div>

            <!-- Prato Direito -->
            <div class="${isBalanced ? 'bg-emerald-600' : 'bg-indigo-600'} text-white rounded-2xl px-3 py-2.5 text-center shadow-md min-w-[115px] transition-colors">
              <div class="text-[10px] uppercase opacity-80 font-bold">Lado B</div>
              <div class="text-base sm:text-lg font-black">${b.rightPrefix}[ ${preFisicaState.testVal} ]</div>
              <div class="text-xs font-bold bg-black/20 rounded-lg mt-1 py-0.5">Peso: ${rightTotal}</div>
            </div>
          </div>

          <!-- Base Triangular da Balança -->
          <div class="w-0 h-0 mx-auto border-l-[22px] border-l-transparent border-r-[22px] border-r-transparent border-b-[28px] ${isBalanced ? 'border-b-emerald-600' : 'border-b-slate-700'}"></div>
        </div>

        <!-- Controles de Peso -->
        <div class="flex items-center justify-center gap-4">
          <button onclick="preFisicaState.testVal=Math.max(0, preFisicaState.testVal-1); playTone('click'); renderPreFisicaModule()"
            class="w-12 h-12 rounded-2xl bg-slate-100 border-2 border-slate-300 font-black text-2xl active:scale-90">−</button>
          <div class="text-center">
            <div class="text-[11px] font-bold text-slate-500">Valor do [ ? ]</div>
            <div class="text-3xl font-black text-slate-900">${preFisicaState.testVal}</div>
          </div>
          <button onclick="preFisicaState.testVal=Math.min(20, preFisicaState.testVal+1); playTone('click'); renderPreFisicaModule()"
            class="w-12 h-12 rounded-2xl bg-cyan-600 text-white font-black text-2xl shadow active:scale-90">+</button>
        </div>

        <button onclick="checkBalance()" class="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-black text-base shadow">
          Confirmar Equilíbrio ✅
        </button>
      </div>
    `;
  } else {
    // Robô Caminhante (Taxa / Velocidade)
    const r = preFisicaState.robotRate;
    const tSec = preFisicaState.robotTargetSec;
    const invSteps = preFisicaState.robotInverseSteps;

    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-cyan-200 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-blue-100 text-blue-900 font-extrabold text-xs">🤖 Velocidade Constante (Taxa)</span>
          <button onclick="generateRobotChallenge(); playTone('click'); renderPreFisicaModule()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
            🔄 Novo Robô
          </button>
        </div>

        <div class="bg-blue-50 border-2 border-blue-200 rounded-2xl p-3.5 text-sm text-blue-950">
          🤖 Este robô dá exatamente <strong>${r} passos a cada 1 segundo</strong>. Complete os dois desafios de investigação!
        </div>

        <!-- Tabela de Proporção -->
        <div class="border-2 border-slate-200 rounded-2xl overflow-hidden text-sm">
          <div class="grid grid-cols-2 bg-slate-800 text-white font-extrabold text-center py-2 text-xs">
            <div>Tempo (Segundos)</div>
            <div>Distância (Passos)</div>
          </div>
          <div class="grid grid-cols-2 text-center py-2 border-b border-slate-200 bg-slate-50 font-bold">
            <div>1 segundo</div>
            <div class="text-blue-700">${r} passos</div>
          </div>
          <div class="grid grid-cols-2 text-center py-2 border-b border-slate-200 font-bold">
            <div>2 segundos</div>
            <div class="text-blue-700">${r * 2} passos</div>
          </div>
          <div class="grid grid-cols-2 text-center py-2.5 border-b border-slate-200 bg-amber-50/70 items-center font-extrabold">
            <div>${tSec} segundos</div>
            <div class="px-2">
              <input id="robotStepsAns" type="number" inputmode="numeric" placeholder="? passos"
                class="w-24 text-center border-2 border-amber-400 rounded-xl py-1 bg-white font-black" />
            </div>
          </div>
          <div class="grid grid-cols-2 text-center py-2.5 bg-purple-50/70 items-center font-extrabold">
            <div class="px-2">
              <input id="robotSecAns" type="number" inputmode="numeric" placeholder="? seg"
                class="w-24 text-center border-2 border-purple-400 rounded-xl py-1 bg-white font-black" />
            </div>
            <div>${invSteps} passos</div>
          </div>
        </div>

        <button onclick="checkRobot()" class="w-full py-3.5 rounded-2xl bg-blue-600 text-white font-black text-base shadow">
          Conferir Tabela do Robô ✅
        </button>
      </div>
    `;
  }

  document.getElementById('appContainer').innerHTML = `
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-black text-slate-900">⚖️ Pré-Física & Balança</h2>
        <button onclick="goHome()" class="text-xs font-bold text-slate-500 hover:text-slate-800">← Voltar</button>
      </div>

      <div class="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
        <button onclick="preFisicaState.subTab='balance'; renderPreFisicaModule()" class="py-2 rounded-xl text-xs font-extrabold ${preFisicaState.subTab==='balance' ? 'bg-white text-cyan-800 shadow-sm' : 'text-slate-600'}">
          ⚖️ Balança de Equilíbrio
        </button>
        <button onclick="preFisicaState.subTab='robot'; renderPreFisicaModule()" class="py-2 rounded-xl text-xs font-extrabold ${preFisicaState.subTab==='robot' ? 'bg-white text-cyan-800 shadow-sm' : 'text-slate-600'}">
          🤖 Robô Caminhante
        </button>
      </div>

      ${contentHTML}
    </div>
  `;
}

function checkBalance() {
  const b = balancePresets[preFisicaState.bIdx];
  if (preFisicaState.testVal === b.targetX) {
    addStars(1, `🎉 Balança perfeitamente equilibrada! Os dois lados pesam ${b.leftBase}!`);
    setTimeout(() => {
      preFisicaState.bIdx = (preFisicaState.bIdx + 1) % balancePresets.length;
      preFisicaState.testVal = 0;
      renderPreFisicaModule();
    }, 1300);
  } else {
    playTone('error');
    showToast('A balança ainda está torta! Ajuste o valor de [ ? ] até os dois pesos ficarem iguais.', 'warn');
  }
}

function checkRobot() {
  const expectedSteps = preFisicaState.robotRate * preFisicaState.robotTargetSec;
  const expectedSec = preFisicaState.robotInverseSteps / preFisicaState.robotRate;
  const ansSteps = parseInt(document.getElementById('robotStepsAns').value, 10);
  const ansSec = parseInt(document.getElementById('robotSecAns').value, 10);

  if (ansSteps === expectedSteps && ansSec === expectedSec) {
    addStars(2, `🎉 Perfeito! Em ${preFisicaState.robotTargetSec}s dá ${expectedSteps} passos, e ${preFisicaState.robotInverseSteps} passos levam ${expectedSec}s!`);
    setTimeout(() => {
      generateRobotChallenge();
      renderPreFisicaModule();
    }, 1400);
  } else {
    playTone('error');
    showToast(`Dica: multiplique os segundos por ${preFisicaState.robotRate} para achar os passos (e divida por ${preFisicaState.robotRate} para achar os segundos)!`, 'error');
  }
}

/* ============================================================================
   MÓDULO 6: RELÓGIO DIGITAL (12H/24H & DURAÇÃO) + GEOMETRIA (RAMPA E CARIMBOS)
   ============================================================================ */
const solidItems = [
  { name: 'Esfera (Bola)', icon: '⚽', rolls: true, stamp: 'Círculo', stampIcon: '⭕', desc: 'Totalmente arredondada, rola para qualquer lado.' },
  { name: 'Cubo (Dado)', icon: '🎲', rolls: false, stamp: 'Quadrado', stampIcon: '🟦', desc: 'Tem 6 faces planas quadradas iguais; desliza mas não rola.' },
  { name: 'Cilindro (Lata)', icon: '🥫', rolls: true, stamp: 'Círculo', stampIcon: '⭕', desc: 'Tem duas bases redondas e corpo curvo; rola se ficar deitado.' },
  { name: 'Bloco Retangular', icon: '📦', rolls: false, stamp: 'Retângulo', stampIcon: '▭', desc: 'Como uma caixa de sapato; faces planas retangulares.' },
  { name: 'Cone (Casquinha)', icon: '🎉', rolls: true, stamp: 'Círculo', stampIcon: '⭕', desc: 'Base circular e uma ponta (vértice); rola deitado.' },
  { name: 'Pirâmide', icon: '⛺', rolls: false, stamp: 'Triângulo', stampIcon: '🔺', desc: 'Lados triangulares planos que se encontram no topo.' }
];

let geoTempoState = {
  subTab: 'clock', // 'clock' ou 'solids'
  simHour: 15, // 0 a 23
  clockChallengeHour12: 3, // tarde/noite
  clockPeriod: 'da tarde', // 'da tarde' ou 'da noite'
  durStart: 14,
  durEnd: 17,
  solidIdx: 0,
  solidTested: false,
  stampAnswer: null
};

function generateClockChallenges() {
  const pmHours = [1, 2, 3, 4, 5, 7, 8, 9, 10];
  const pick = pmHours[Math.floor(Math.random() * pmHours.length)];
  geoTempoState.clockChallengeHour12 = pick;
  geoTempoState.clockPeriod = pick <= 5 ? 'da tarde' : 'da noite';

  const start = Math.floor(Math.random() * 10) + 8; // 8 às 17
  const dur = Math.floor(Math.random() * 4) + 2; // 2 a 5 horas
  geoTempoState.durStart = start;
  geoTempoState.durEnd = start + dur;
}

function getPeriodInfo(h24) {
  if (h24 === 0) return { label: 'Meia-noite (Madrugada)', h12: '12:00 da noite', badge: '🌙' };
  if (h24 < 6) return { label: 'Madrugada', h12: `${h24}h da madrugada`, badge: '🌙' };
  if (h24 < 12) return { label: 'Manhã', h12: `${h24}h da manhã`, badge: '☀️' };
  if (h24 === 12) return { label: 'Meio-dia', h12: '12:00 (Meio-dia)', badge: '☀️' };
  if (h24 < 18) return { label: 'Tarde (+12h)', h12: `${h24 - 12}h da tarde`, badge: '🌤️' };
  return { label: 'Noite (+12h)', h12: `${h24 - 12}h da noite`, badge: '🌃' };
}

function renderGeoTempoModule() {
  let contentHTML = '';

  if (geoTempoState.subTab === 'clock') {
    const hStr = String(geoTempoState.simHour).padStart(2, '0');
    const pInfo = getPeriodInfo(geoTempoState.simHour);

    // Reta numérica das horas para o problema de duração
    const timelineHours = [];
    for (let h = geoTempoState.durStart; h <= geoTempoState.durEnd; h++) timelineHours.push(h);

    contentHTML = `
      <div class="space-y-4 pop-in">
        <!-- Simulador Interativo 12h <-> 24h -->
        <div class="bg-white rounded-3xl p-4 border-2 border-lime-300 shadow-sm space-y-3">
          <div class="text-xs font-extrabold text-lime-900 uppercase">Simulador de Relógio Digital (12h ↔ 24h)</div>

          <div class="bg-slate-900 text-emerald-400 rounded-3xl p-4 text-center shadow-inner">
            <div class="text-xs font-bold text-slate-400 uppercase mb-1">${pInfo.badge} ${pInfo.label}</div>
            <div class="text-5xl font-black tracking-wider font-mono">${hStr}:00</div>
            <div class="text-sm font-extrabold text-amber-300 mt-1.5">Equivale a: ${pInfo.h12}</div>
          </div>

          <div class="flex items-center gap-3">
            <button onclick="geoTempoState.simHour=(geoTempoState.simHour+23)%24; playTone('click'); renderGeoTempoModule()"
              class="w-11 h-11 rounded-xl bg-slate-100 font-black text-xl">−</button>
            <input type="range" min="0" max="23" value="${geoTempoState.simHour}"
              oninput="geoTempoState.simHour=parseInt(this.value,10); renderGeoTempoModule()"
              class="flex-1 accent-lime-600 h-3 cursor-pointer" />
            <button onclick="geoTempoState.simHour=(geoTempoState.simHour+1)%24; playTone('click'); renderGeoTempoModule()"
              class="w-11 h-11 rounded-xl bg-lime-600 text-white font-black text-xl">+</button>
          </div>
        </div>

        <!-- Desafio 1: Conversão 12h -> 24h -->
        <div class="bg-white rounded-3xl p-4 border-2 border-sky-200 shadow-sm space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold text-sky-900 uppercase">Desafio 1 • Horário Contínuo (24h)</span>
            <button onclick="generateClockChallenges(); playTone('click'); renderGeoTempoModule()" class="text-xs font-bold text-slate-500">🔄 Novo</button>
          </div>
          <p class="text-sm text-slate-700">
            São <strong>${geoTempoState.clockChallengeHour12} horas ${geoTempoState.clockPeriod}</strong>. Como esse horário aparece no relógio digital 24h? (Dica: some +12)
          </p>
          <div class="flex items-center gap-2">
            <input id="clock24Input" type="number" inputmode="numeric" placeholder="Ex: 15"
              class="w-28 text-center text-2xl font-black border-2 border-slate-300 rounded-2xl py-2" />
            <span class="text-2xl font-black text-slate-500">: 00</span>
            <button onclick="checkClock24()" class="flex-1 py-3 rounded-2xl bg-sky-600 text-white font-black text-sm shadow">
              Conferir ✅
            </button>
          </div>
        </div>

        <!-- Desafio 2: Duração na Reta Numérica -->
        <div class="bg-white rounded-3xl p-4 border-2 border-amber-200 shadow-sm space-y-3">
          <div class="text-xs font-extrabold text-amber-900 uppercase">Desafio 2 • Quanto Tempo Durou? (Saltos na Reta)</div>
          <p class="text-sm text-slate-700">
            Uma atividade começou às <strong>${String(geoTempoState.durStart).padStart(2, '0')}:00</strong> e terminou às <strong>${String(geoTempoState.durEnd).padStart(2, '0')}:00</strong>. Conte os saltos na reta:
          </p>

          <!-- Reta Numérica Visual das Horas -->
          <div class="flex items-center justify-between bg-amber-50 p-3 rounded-2xl border border-amber-200 overflow-x-auto">
            ${timelineHours.map((h, i) => `
              <div class="flex items-center">
                <div class="px-2.5 py-1.5 rounded-xl bg-white border-2 border-amber-400 font-black text-xs text-amber-950">${String(h).padStart(2, '0')}h</div>
                ${i < timelineHours.length - 1 ? '<span class="text-amber-600 font-black mx-1">↷</span>' : ''}
              </div>
            `).join('')}
          </div>

          <div class="flex gap-2">
            <input id="durInput" type="number" inputmode="numeric" placeholder="Quantas horas?"
              class="flex-1 text-center text-xl font-black border-2 border-slate-300 rounded-2xl py-2.5" />
            <button onclick="checkDuration()" class="px-6 py-2.5 rounded-2xl bg-amber-500 text-white font-black text-sm shadow">
              Conferir ✅
            </button>
          </div>
        </div>
      </div>
    `;
  } else {
    // Sólidos Geométricos: Rampa e Carimbos
    const item = solidItems[geoTempoState.solidIdx];
    const shapes = ['Círculo', 'Quadrado', 'Retângulo', 'Triângulo'];

    contentHTML = `
      <div class="bg-white rounded-3xl p-4 border-2 border-lime-300 shadow-sm space-y-4 pop-in">
        <div class="flex items-center justify-between">
          <span class="px-3 py-1 rounded-full bg-lime-100 text-lime-900 font-extrabold text-xs">Sólido ${geoTempoState.solidIdx + 1} de ${solidItems.length}</span>
          <button onclick="geoTempoState.solidIdx=(geoTempoState.solidIdx+1)%solidItems.length; geoTempoState.solidTested=false; geoTempoState.stampAnswer=null; playTone('click'); renderGeoTempoModule()"
            class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
            Próximo Sólido →
          </button>
        </div>

        <div class="text-center bg-slate-50 rounded-3xl p-4 border border-slate-200">
          <div class="text-6xl mb-2">${item.icon}</div>
          <h3 class="text-xl font-black text-slate-900">${item.name}</h3>
          <p class="text-xs text-slate-600 mt-1">${item.desc}</p>
        </div>

        <!-- Teste 1: Rola ou Não Rola? -->
        <div class="border-2 border-slate-200 rounded-2xl p-3 space-y-2.5">
          <div class="text-xs font-extrabold text-slate-700 uppercase">1. Teste da Rampa: Este sólido rola ou não rola?</div>
          <div class="grid grid-cols-2 gap-2">
            <button onclick="testSolidRoll(true)" class="py-3 rounded-2xl bg-cyan-50 border-2 border-cyan-300 text-cyan-950 font-extrabold text-sm active:scale-95">
              🔄 Rola (Corpo Redondo)
            </button>
            <button onclick="testSolidRoll(false)" class="py-3 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 font-extrabold text-sm active:scale-95">
              🛑 Não Rola (Poliedro)
            </button>
          </div>
          ${geoTempoState.solidTested ? `
            <div class="text-xs font-extrabold text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 pop-in">
              ✅ Correto! ${item.rolls ? 'Como tem superfície arredondada, ele ROLA na rampa!' : 'Como tem apenas faces planas, ele NÃO rola!'}
            </div>
          ` : ''}
        </div>

        <!-- Teste 2: Fábrica de Carimbos -->
        <div class="border-2 border-slate-200 rounded-2xl p-3 space-y-2.5">
          <div class="text-xs font-extrabold text-slate-700 uppercase">2. Fábrica de Carimbos: Qual figura plana ele carimba no papel?</div>
          <div class="grid grid-cols-2 gap-2">
            ${shapes.map(sh => `
              <button onclick="testSolidStamp('${sh}')"
                class="py-2.5 rounded-xl border-2 font-extrabold text-xs transition ${geoTempoState.stampAnswer === sh ? 'bg-emerald-600 border-emerald-700 text-white' : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'}">
                ${sh}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  document.getElementById('appContainer').innerHTML = `
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-black text-slate-900">⏰ Tempo & Geometria 3D</h2>
        <button onclick="goHome()" class="text-xs font-bold text-slate-500 hover:text-slate-800">← Voltar</button>
      </div>

      <div class="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
        <button onclick="geoTempoState.subTab='clock'; renderGeoTempoModule()" class="py-2 rounded-xl text-xs font-extrabold ${geoTempoState.subTab==='clock' ? 'bg-white text-lime-800 shadow-sm' : 'text-slate-600'}">
          ⏰ Relógio & Duração
        </button>
        <button onclick="geoTempoState.subTab='solids'; renderGeoTempoModule()" class="py-2 rounded-xl text-xs font-extrabold ${geoTempoState.subTab==='solids' ? 'bg-white text-lime-800 shadow-sm' : 'text-slate-600'}">
          🎲 Sólidos & Carimbos
        </button>
      </div>

      ${contentHTML}
    </div>
  `;
}

function checkClock24() {
  const val = parseInt(document.getElementById('clock24Input').value, 10);
  const expected = geoTempoState.clockChallengeHour12 + 12;
  if (val === expected) {
    addStars(1, `🎉 Perfeito! ${geoTempoState.clockChallengeHour12}h ${geoTempoState.clockPeriod} = ${expected}:00!`);
    setTimeout(() => {
      generateClockChallenges();
      renderGeoTempoModule();
    }, 1200);
  } else {
    playTone('error');
    showToast(`Dica: some ${geoTempoState.clockChallengeHour12} + 12 para achar a hora depois do meio-dia!`, 'error');
  }
}

function checkDuration() {
  const val = parseInt(document.getElementById('durInput').value, 10);
  const expected = geoTempoState.durEnd - geoTempoState.durStart;
  if (val === expected) {
    addStars(1, `🎉 Isso mesmo! De ${geoTempoState.durStart}h até ${geoTempoState.durEnd}h são ${expected} horas!`);
    setTimeout(() => {
      generateClockChallenges();
      renderGeoTempoModule();
    }, 1200);
  } else {
    playTone('error');
    showToast(`Conte quantas setinhas (↷) existem entre ${geoTempoState.durStart}h e ${geoTempoState.durEnd}h!`, 'warn');
  }
}

function testSolidRoll(guessRolls) {
  const item = solidItems[geoTempoState.solidIdx];
  if (guessRolls === item.rolls) {
    if (!geoTempoState.solidTested) addStars(1, `🎉 Acertou o teste da rampa com ${item.name}!`);
    geoTempoState.solidTested = true;
    renderGeoTempoModule();
  } else {
    playTone('error');
    showToast('Olhe para os lados desse objeto: ele tem partes redondas ou só lados retos?', 'error');
  }
}

function testSolidStamp(guessShape) {
  const item = solidItems[geoTempoState.solidIdx];
  if (guessShape === item.stamp) {
    if (geoTempoState.stampAnswer !== item.stamp) {
      addStars(1, `🎉 Carimbo perfeito! ${item.stampIcon} ${item.stamp}!`);
    }
    geoTempoState.stampAnswer = guessShape;
    renderGeoTempoModule();
  } else {
    playTone('error');
    showToast(`Se encostarmos a base de ${item.name} na tinta, qual contorno aparece?`, 'warn');
  }
}

/* Inicialização */
window.addEventListener('DOMContentLoaded', () => {
  updateHeaderUI();
  renderHome();
});

/* ============================================================================
   ESTAÇÃO 01 — CONSTRUINDO O PENSAMENTO MATEMÁTICO
   Conteúdo pedagógico: classificação, relações, padrões, contagem,
   composição, ordenação, sistema decimal, estimativa e problemas.
   ============================================================================ */
const foundationUnits = [
 {id:"classificar",n:1,title:"Classificar e agrupar",question:"O que os objetos têm em comum?",goal:"Identificar atributos, criar critérios de classificação e compreender que um mesmo objeto pode pertencer a diferentes grupos.",concrete:"Separe objetos reais por cor, forma, tamanho ou material. Depois misture tudo e escolha outro critério. Pergunte: um objeto pode ser azul e redondo ao mesmo tempo?",pictorial:"Observe as peças abaixo. Primeiro agrupe por cor; depois, reorganize por forma. Repare que a classificação depende da regra escolhida.",abstract:"Um conjunto é uma coleção de elementos reunidos segundo um critério. O critério precisa ser claro: por exemplo, 'figuras vermelhas' ou 'figuras com três lados'.",activity:"Qual critério reúne exatamente o círculo azul e o quadrado azul?",choices:["Mesma cor","Mesma forma","Mesmo tamanho"],answer:0,explain:"Os dois objetos são azuis. A forma é diferente, mas ambos pertencem ao grupo definido pela cor azul.",challenge:"Crie dois critérios diferentes para separar os mesmos objetos. Explique por que uma peça pode pertencer a dois grupos ao mesmo tempo."},
 {id:"correspondencia",n:2,title:"Correspondência e comparação",question:"Como descobrir se há a mesma quantidade sem contar tudo?",goal:"Relacionar elementos um a um e comparar quantidades usando mais, menos e igual.",concrete:"Coloque um prato para cada pessoa e distribua um copo para cada prato. Se sobrar prato ou copo, os grupos não têm a mesma quantidade.",pictorial:"Imagine duas fileiras: ● ● ● ● e ▲ ▲ ▲. Faça pares, ligando cada círculo a um triângulo. Um círculo ficará sem par.",abstract:"A correspondência um a um permite comparar conjuntos. Se todos os elementos de um grupo encontram um único par no outro e não sobra nenhum, as quantidades são iguais.",activity:"Há 5 crianças e 4 cadeiras. O que acontece quando cada criança tenta ocupar uma cadeira?",choices:["Sobra uma cadeira","Falta uma cadeira","Há a mesma quantidade"],answer:1,explain:"Quatro cadeiras atendem quatro crianças. Uma quinta criança fica sem cadeira: há uma criança a mais que cadeiras.",challenge:"Explique como comparar 18 objetos com 19 objetos sem contar novamente cada objeto, se eles já estiverem organizados em pares."},
 {id:"padroes",n:3,title:"Sequências e padrões",question:"O que muda e o que permanece?",goal:"Perceber regularidades, descrever regras e prever elementos seguintes.",concrete:"Monte uma sequência com tampinhas: vermelha, azul, azul; vermelha, azul, azul. Peça que outra pessoa continue e explique a regra.",pictorial:"Observe: ▲ ● ● ▲ ● ● ▲ __ __. O bloco de três símbolos se repete.",abstract:"Uma sequência é uma organização de elementos segundo uma regra. Identificar a regra é mais importante do que apenas adivinhar o próximo elemento.",activity:"Complete: 2, 4, 6, 8, __.",choices:["9","10","12"],answer:1,explain:"Cada termo aumenta 2 unidades. São números pares consecutivos: 2, 4, 6, 8, 10.",challenge:"Crie uma sequência com pelo menos seis termos e uma regra que não seja simplesmente somar sempre o mesmo número."},
 {id:"contagem",n:4,title:"Contagem e cardinalidade",question:"O último número contado representa o quê?",goal:"Contar com correspondência, compreender que a ordem da contagem não altera a quantidade e distinguir número contado de posição.",concrete:"Espalhe sete peças. Toque ou mova cada peça uma única vez enquanto conta. Depois reorganize as peças e conte novamente.",pictorial:"● ● ● ● ● ● ●. Mesmo que os pontos fiquem mais afastados ou mais próximos, continuam sendo sete pontos.",abstract:"O princípio cardinal afirma que o último número dito ao contar representa a quantidade total do conjunto. A disposição espacial não altera essa quantidade.",activity:"Você contou 6 blocos. Depois afastou os blocos, sem acrescentar nem retirar nenhum. Quantos existem agora?",choices:["Menos de 6","Exatamente 6","Mais de 6"],answer:1,explain:"Apenas a posição mudou. Como nenhum bloco foi acrescentado ou retirado, a quantidade permanece seis.",challenge:"Conte os objetos de uma coleção em ordens diferentes e explique por que o total não muda."},
 {id:"composicao",n:5,title:"Compor e decompor quantidades",question:"Uma quantidade pode ser formada de maneiras diferentes?",goal:"Entender parte-todo, decompor números e reconhecer diferentes combinações para uma mesma quantidade.",concrete:"Use oito tampinhas. Separe em dois grupos: 5 e 3; depois 6 e 2; depois 4 e 4. Junte novamente e confirme o total.",pictorial:"8 pode ser representado como [●●●●●] + [●●●] ou [●●●●] + [●●●●].",abstract:"Decompor é representar uma quantidade como soma de partes. Por exemplo: 8 = 5 + 3 = 6 + 2 = 4 + 4.",activity:"Qual alternativa também forma 9?",choices:["4 + 4","6 + 3","7 + 1"],answer:1,explain:"6 + 3 = 9. As outras alternativas formam 8.",challenge:"Encontre todas as maneiras de formar 10 usando duas parcelas inteiras não negativas. Organize sem repetir a ordem."},
 {id:"reta",n:6,title:"Reta numérica e ordenação",question:"Como os números mostram posição e distância?",goal:"Ordenar números, interpretar vizinhança, intervalos e deslocamentos.",concrete:"Faça uma linha no chão com fita. Marque posições igualmente espaçadas e caminhe para frente e para trás contando os passos.",pictorial:"Na reta, 2 fica antes de 5. A distância entre eles é de três intervalos: 2→3→4→5.",abstract:"A reta numérica organiza números em ordem. À direita ficam números maiores; à esquerda, menores. A distância entre marcas representa a diferença entre valores.",activity:"Na reta numérica, qual número está exatamente 3 unidades à direita do 4?",choices:["1","7","8"],answer:1,explain:"Avançando três unidades: 4→5→6→7. Portanto, chegamos ao 7.",challenge:"Partindo do 3, avance 5 unidades e depois volte 2. Registre os deslocamentos e o resultado final."},
 {id:"decimal",n:7,title:"Sistema de numeração decimal",question:"Por que agrupamos de dez em dez?",goal:"Compreender agrupamentos de base dez e a relação entre unidades de ordens diferentes.",concrete:"Junte dez palitos e prenda com um elástico. Um feixe representa uma dezena; palitos soltos representam unidades.",pictorial:"23 = duas barras de dez + três cubinhos de um. A imagem mostra 2 dezenas e 3 unidades.",abstract:"Nosso sistema é decimal porque cada ordem vale dez vezes a ordem imediatamente à direita: 10 unidades formam 1 dezena; 10 dezenas formam 1 centena.",activity:"Quantas unidades existem em 3 dezenas?",choices:["3","13","30"],answer:2,explain:"Cada dezena equivale a 10 unidades. Portanto, 3 dezenas = 3 × 10 = 30 unidades.",challenge:"Represente 42 de três maneiras: com dezenas e unidades, como soma e como agrupamento de unidades."},
 {id:"posicional",n:8,title:"Valor posicional",question:"O algarismo vale sempre a mesma coisa?",goal:"Distinguir algarismo de valor posicional e interpretar números com zeros.",concrete:"Monte 24 com duas barras de dez e quatro cubos. Troque as duas barras por vinte cubos: a quantidade não muda.",pictorial:"No número 242, o algarismo 2 aparece nas centenas e nas unidades. Seus valores são diferentes: 200 e 2.",abstract:"O valor de um algarismo depende da posição que ocupa. Em 352, temos 3 centenas, 5 dezenas e 2 unidades: 300 + 50 + 2.",activity:"No número 407, o que representa o algarismo 4?",choices:["4 unidades","4 dezenas","4 centenas"],answer:2,explain:"O 4 está na ordem das centenas. Seu valor posicional é 400. O zero indica ausência de dezenas.",challenge:"Compare 305 e 350. Explique por que os mesmos algarismos em posições diferentes formam números diferentes."},
 {id:"estimativa",n:9,title:"Estimativa e cálculo mental",question:"Como saber se uma resposta é razoável?",goal:"Estimar resultados, usar referências numéricas e verificar cálculos sem depender sempre de algoritmos escritos.",concrete:"Separe aproximadamente 20 grãos de feijão sem contar. Depois conte e compare a estimativa com o total real.",pictorial:"Para estimar 48 + 31, pense em aproximadamente 50 + 30. O resultado deve ficar perto de 80.",abstract:"Estimativa é uma aproximação útil para antecipar resultados e detectar erros. Arredondar pode simplificar o cálculo, desde que saibamos que o resultado é aproximado.",activity:"Sem fazer a conta exata, qual é a melhor estimativa para 198 + 203?",choices:["Perto de 100","Perto de 300","Perto de 400"],answer:2,explain:"198 está perto de 200 e 203 também. 200 + 200 = 400, então o resultado exato ficará perto de 400.",challenge:"Estime 49 × 21 usando números próximos e depois calcule exatamente. Compare as duas respostas."},
 {id:"problemas",n:10,title:"Resolver problemas fundamentais",question:"Como escolher uma estratégia quando o enunciado não diz qual conta fazer?",goal:"Interpretar situações, selecionar dados relevantes, planejar, resolver e verificar a resposta.",concrete:"Encene a situação com objetos. Se o problema fala de repartir, distribua; se fala de comparar, forme pares; se fala de juntar, reúna grupos.",pictorial:"Desenhe a situação ou use um modelo de barras. Registre o que se sabe, o que se procura e como as quantidades se relacionam.",abstract:"Use o ciclo de Pólya: compreender, planejar, executar e revisar. A operação deve surgir da relação descrita, não de uma palavra isolada do enunciado.",activity:"Uma biblioteca tinha 28 livros em uma mesa. Colocou mais 17 e depois emprestou 9. Quantos livros ficaram na mesa?",choices:["36","45","54"],answer:0,explain:"Primeiro juntamos os livros: 28 + 17 = 45. Depois retiramos os emprestados: 45 − 9 = 36. A resposta é 36 livros.",challenge:"Resolva o problema de outra maneira, desenhando uma barra ou decompondo os números. Depois invente uma situação com as mesmas operações."}
];

let foundationState = {unit:0,showAnswer:false,answered:{}};
function foundationProgress(){return appState.foundationCompleted||(appState.foundationCompleted={});}
function renderFoundationsModule(){
 const unit=foundationUnits[foundationState.unit];
 const completed=foundationProgress();
 const completedCount=Object.keys(completed).filter(id=>completed[id]).length;
 const pct=Math.round(completedCount/foundationUnits.length*100);
 const isDone=!!completed[unit.id];
 const selected=foundationState.cpaView||'concreto';
 const stages=[
  {id:'concreto',title:'Concreto',label:'Experimentar',icon:'🧩',text:unit.concrete},
  {id:'pictorico',title:'Pictórico',label:'Visualizar',icon:'👁️',text:unit.pictorial},
  {id:'abstrato',title:'Abstrato',label:'Generalizar',icon:'✳️',text:unit.abstract}
 ];
 const stage=stages.find(s=>s.id===selected)||stages[0];
 const visual=['🔵　🟦　🔴　🟨','●　●　●　●　●　　 ▲　▲　▲　▲','▲　●　●　│　▲　●　●　│　▲　?　?','●　●　●　●　●　●　●','5 + 3 = 8　　 6 + 2 = 8','0 ─ 1 ─ 2 ─ 3 ─ 4 ─ 5 ─ 6 ─ 7 ─ 8','▰▰ + ▪▪▪ = 23','300 + 50 + 2 = 352','≈ 200 + 200 ≈ 400','COMPREENDER → PLANEJAR → RESOLVER → REVISAR'][unit.n-1];
 let html='<div class="foundation-shell">'+
 '<div class="foundation-topline"><button onclick="goHome()" class="foundation-back">← Início</button><div class="foundation-breadcrumb">MATEMÁTICA BASE <i>/</i> <strong>ESTAÇÃO 01</strong></div><span class="foundation-count">'+completedCount+'/10</span></div>'+
 '<section class="foundation-hero foundation-hero-v2"><div class="foundation-hero-copy"><span class="foundation-eyebrow"><span class="foundation-eyebrow-dot"></span> JORNADA DE APRENDIZAGEM · 01</span><h1>Construindo o<br><em>pensamento matemático.</em></h1><p>Antes de calcular, aprendemos a observar, comparar, organizar ideias e descobrir relações.</p><div class="foundation-hero-meta"><span>10 unidades</span><b>·</b><span>Aprendizagem por domínio</span><b>·</b><span>Método CPA</span></div></div>'+
 '<div class="foundation-hero-art" aria-hidden="true"><div class="foundation-orbit orbit-one"></div><div class="foundation-orbit orbit-two"></div><div class="foundation-art-card art-card-a">●<small>quantidade</small></div><div class="foundation-art-card art-card-b">＋<small>relação</small></div><div class="foundation-art-card art-card-c">＝<small>ideia</small></div><div class="foundation-art-center">∑</div></div>'+
 '<div class="foundation-overview"><div class="foundation-overview-label"><span>Seu percurso</span><strong>'+pct+'%</strong></div><div class="foundation-progress foundation-progress-v2"><span style="width:'+pct+'%"></span></div><div class="foundation-overview-foot"><span>'+(completedCount===10?'Estação concluída!':(10-completedCount)+' unidades para explorar')+'</span><span>'+completedCount+' de 10 concluídas</span></div></div></section>'+
 '<section class="foundation-journey"><div class="foundation-section-heading"><div><span class="foundation-kicker">O CAMINHO</span><h2>Uma ideia de cada vez.</h2></div><span class="foundation-section-note">Escolha uma unidade para começar</span></div><div class="foundation-unit-grid">';
 html+=foundationUnits.map((u,i)=>'<button type="button" onclick="selectFoundationUnit('+i+')" class="foundation-unit '+(i===foundationState.unit?'is-active ':'')+(completed[u.id]?'is-complete':'')+'"><span class="foundation-unit-index">'+(completed[u.id]?'✓':String(i+1).padStart(2,'0'))+'</span><span class="foundation-unit-name">'+u.title+'</span><span class="foundation-unit-status">'+(completed[u.id]?'Dominada':i===foundationState.unit?'Em estudo':'Explorar unidade')+'</span></button>').join('');
 html+='</div></section><section class="foundation-workspace"><div class="foundation-workspace-head"><div><span class="foundation-kicker">UNIDADE '+String(unit.n).padStart(2,'0')+' <span class="foundation-head-dot">•</span> '+(isDone?'CONCLUÍDA':'EM APRENDIZAGEM')+'</span><h2>'+unit.title+'</h2><p>'+unit.question+'</p></div><div class="foundation-unit-number">'+String(unit.n).padStart(2,'0')+'<small>/ 10</small></div></div>'+
 '<div class="foundation-goal"><span class="foundation-goal-icon">◎</span><div><strong>O que vamos desenvolver</strong><p>'+unit.goal+'</p></div></div>'+
 '<div class="foundation-cpa-header"><div><span class="foundation-kicker">APRENDA EM TRÊS CAMADAS</span><h3>Da experiência à ideia matemática.</h3></div><span class="foundation-cpa-mark">C <i>→</i> P <i>→</i> A</span></div><div class="foundation-stage-tabs">';
 html+=stages.map(s=>'<button type="button" onclick="setFoundationStage(\''+s.id+'\')" class="foundation-stage-tab '+(selected===s.id?'is-selected':'')+'"><span class="foundation-stage-icon">'+s.icon+'</span><span class="foundation-stage-text"><small>ETAPA '+(s.id==='concreto'?'01':s.id==='pictorico'?'02':'03')+'</small><strong>'+s.title+'</strong><em>'+s.label+'</em></span><span class="foundation-stage-arrow">↗</span></button>').join('');
 html+='</div><div class="foundation-stage-panel"><div class="foundation-stage-panel-copy"><span class="foundation-stage-chip">'+stage.icon+' '+stage.title.toUpperCase()+'</span><h3>'+(selected==='concreto'?'Vamos experimentar.':selected==='pictorico'?'Agora, torne a ideia visível.':'O que essa experiência nos ensina?')+'</h3><p>'+stage.text+'</p><div class="foundation-material-tip"><strong>'+(selected==='concreto'?'Experimento sugerido':selected==='pictorico'?'Observe a representação':'Conecte com a matemática')+'</strong><span>'+(selected==='concreto'?'Use objetos simples de casa. Mude a organização e observe o que permanece igual.':selected==='pictorico'?'Explique o que cada símbolo, grupo ou posição está mostrando.':'Explique a regra com suas palavras e pense se ela vale em outro exemplo.')+'</span></div></div><div class="foundation-visual-board"><span class="foundation-board-label">REPRESENTAÇÃO</span><div class="foundation-board-visual">'+visual+'</div><span class="foundation-board-caption">'+(selected==='concreto'?'Explore com as mãos':selected==='pictorico'?'Observe as relações':'Registre a estrutura matemática')+'</span></div></div>'+
 '<div class="foundation-check"><div class="foundation-check-heading"><span class="foundation-kicker">PARE E PENSE</span><span class="foundation-check-tag">VERIFICAÇÃO RÁPIDA</span></div><h3>'+unit.activity+'</h3><div class="foundation-answer-list">';
 html+=unit.choices.map((c,i)=>'<button type="button" class="foundation-choice" onclick="answerFoundation('+i+')" id="foundation-choice-'+i+'"><span class="foundation-answer-letter">'+String.fromCharCode(65+i)+'</span><span>'+c+'</span><span class="foundation-answer-indicator"></span></button>').join('');
 html+='</div><div id="foundation-feedback" class="foundation-feedback hidden"></div></div>'+
 '<div class="foundation-challenge"><div class="foundation-challenge-icon">✦</div><div><span class="foundation-kicker">DESAFIO DE RACIOCÍNIO</span><h3>Vá além da resposta.</h3><p>'+unit.challenge+'</p><small>Explique seu caminho, procure outra estratégia e verifique se sua ideia funciona.</small></div></div>'+
 '<div class="foundation-navigation"><button type="button" onclick="previousFoundationUnit()" '+(foundationState.unit===0?'disabled':'')+'>← Unidade anterior</button><span>'+String(unit.n).padStart(2,'0')+' <i>de</i> 10</span><button type="button" class="foundation-next" onclick="nextFoundationUnit()">'+(foundationState.unit===9?'Rever estação':'Próxima unidade')+' <b>→</b></button></div>'+
 (isDone?'<div class="foundation-complete-note">✓ Esta unidade foi marcada como concluída no percurso de aprendizagem da família.</div>':'')+'</section><p class="foundation-principle">O acerto é só o começo. O domínio aparece quando a criança consegue explicar, representar de outra forma e usar a ideia em uma situação nova.</p></div>';
 document.getElementById('appContainer').innerHTML=html;
 if(foundationState.answered[unit.id]!==undefined){
  const feedback=document.getElementById('foundation-feedback');
  document.querySelectorAll('.foundation-choice').forEach((button,i)=>{button.disabled=true;if(foundationState.answered[unit.id]===true&&i===unit.answer)button.classList.add('correct');});
  feedback.className='foundation-feedback '+(foundationState.answered[unit.id]?'is-correct':'is-review');
  feedback.innerHTML='<strong>'+(foundationState.answered[unit.id]?'Isso mesmo! Você identificou a relação.':'Vamos analisar a ideia.')+'</strong><p>'+unit.explain+'</p>';
 }
}
function setFoundationStage(stage){foundationState.cpaView=stage;renderFoundationsModule();}
function selectFoundationUnit(index){if(index===foundationState.unit)return;foundationState.unit=index;foundationState.showAnswer=false;animateAppView();renderFoundationsModule();}
function answerFoundation(index){
 const unit=foundationUnits[foundationState.unit];
 const feedback=document.getElementById('foundation-feedback');
 const correct=index===unit.answer;
 foundationState.answered[unit.id]=correct;
 document.querySelectorAll('.foundation-choice').forEach((button,i)=>{
  button.disabled=true;
  if(i===unit.answer)button.classList.add('correct');
  else if(i===index)button.classList.add('incorrect');
 });
 feedback.className='foundation-feedback '+(correct?'is-correct':'is-review');
 feedback.innerHTML='<strong>'+(correct?'Muito bem! Você identificou a relação.':'Vamos analisar com calma.')+'</strong><p>'+unit.explain+'</p>';
 if(correct&&!foundationProgress()[unit.id]){
  foundationProgress()[unit.id]=true;
  saveState();
  addStars(1,'Boa compreensão! +1 estrela.');
 }
}
function nextFoundationUnit(){if(foundationState.unit<foundationUnits.length-1)foundationState.unit++;else foundationState.unit=0;animateAppView();renderFoundationsModule();}
function previousFoundationUnit(){if(foundationState.unit>0){foundationState.unit--;animateAppView();}renderFoundationsModule();}

/* Integração da Estação 01 ao hub existente. */
const originalRenderHome = renderHome;
renderHome = function(){
 originalRenderHome();
 const container=document.getElementById('appContainer');
 const grid=container.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2');
 if(!grid)return;
 const card=document.createElement('button');
 card.type='button';
 card.className='text-left bg-white rounded-3xl p-4 border-2 border-teal-200 shadow-sm hover:shadow-md active:scale-[0.98] transition flex items-start gap-3.5';
 card.innerHTML='<div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white flex items-center justify-center text-2xl shrink-0 shadow-sm">🧠</div><div class="flex-1 min-w-0"><span class="inline-block text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Nova estação · 10 unidades</span><h3 class="text-base font-extrabold text-slate-900 leading-snug">0. Pensamento Matemático</h3><p class="text-xs text-slate-600 mt-0.5 leading-relaxed">Classificação, padrões, quantidades, sistema decimal e resolução de problemas.</p></div>';
 card.addEventListener('click',()=>{playTone('click');setActiveNav('home');renderFoundationsModule();});
 grid.prepend(card);
};

const paifessorLessons={
 decimal:{title:'Sistema decimal',why:'Compreender que o sistema agrupa quantidades de dez em dez e que a posição do algarismo determina seu valor.',materials:'Tampinhas, palitos, elásticos, cartões com algarismos e quadro de dezenas/unidades.',steps:['Peça que organizem 23 objetos sem contar um a um repetidamente.','Convide a formar grupos de dez e observar o que sobra.','Desenhe os grupos e conecte a representação ao quadro D/U.','Registre 23 = 2 dezenas + 3 unidades; compare com 32.'],questions:['O que representa o 2 em 23? E em 32?','Como trocar dez unidades por uma dezena sem alterar a quantidade?'],pitfall:'Não apresente “o 2 vale 20” como regra isolada. Relacione o valor à posição e aos agrupamentos.',activities:[['Representar','Mostre 34 como dezenas e unidades.'],['Comparar','Explique por que 42 é maior que 24.'],['Reagrupar','Represente 3 dezenas e 15 unidades de outra maneira.'],['Desafio','Crie um número com 5 dezenas, maior que 53 e menor que 58.']],answers:['3 dezenas e 4 unidades.','42 tem 4 dezenas; 24 tem 2 dezenas.','4 dezenas e 5 unidades (45).','54, 55, 56 ou 57.']},
 subtracao:{title:'Subtração e reagrupamento',why:'Entender a subtração como retirar, comparar e encontrar a diferença; compreender a troca de uma dezena por dez unidades.',materials:'Palitos agrupados em dezenas, elásticos, quadro D/U e reta numérica.',steps:['Apresente 32 − 18 e peça uma estimativa antes de calcular.','Monte 3 dezenas e 2 unidades; pergunte como retirar 8 unidades.','Desfaça uma dezena e troque por 10 unidades.','Calcule 12 − 8 e depois 2 dezenas − 1 dezena. Confira somando 14 + 18 e verifique se retorna a 32.'],questions:['Por que uma dezena pode ser trocada por dez unidades?','A quantidade total mudou?','Como a adição confere a subtração?'],pitfall:'Evite ensinar apenas “empresta um”. Mostre que uma dezena é reagrupada em dez unidades.',activities:[['Representar','Mostre 41 − 26 com dezenas e unidades.'],['Calcular','Resolva 53 − 27 e registre a troca.'],['Conferir','Verifique 64 − 38 pela adição.'],['Desafio','Crie uma subtração com reagrupamento cujo resultado seja 25.']],answers:['3 dezenas e 11 unidades; resultado 15.','2 dezenas e 13 unidades; resultado 26.','38 + 26 = 64.','Exemplo: 42 − 17 = 25.']},
 multiplicacao:{title:'Multiplicação',why:'Compreender a multiplicação como grupos iguais, adição repetida e arranjos retangulares.',materials:'Tampinhas, pratinhos, papel quadriculado e cartões numéricos.',steps:['Monte 3 grupos com 4 tampinhas e conte por grupos.','Registre 4 + 4 + 4 e relacione com 3 × 4.','Organize as peças em linhas e colunas.','Compare 3 × 4 e 4 × 3 no arranjo e explique o total.'],questions:['O que cada fator informa?','Como descobrir 6 × 4 sem contar de um em um?'],pitfall:'Não comece pela tabuada decorada. Garanta que a criança interprete os fatores e construa o total.',activities:[['Grupos','Desenhe 5 grupos com 3 elementos.'],['Arranjo','Represente 4 × 6 em linhas e colunas.'],['Estratégia','Descubra 8 × 4 usando o dobro de 4 × 4.'],['Desafio','Organize 24 frutas em caixas com a mesma quantidade de três maneiras.']],answers:['5 × 3 = 15; 3 + 3 + 3 + 3 + 3.','4 linhas de 6; total 24.','O dobro de 16 é 32.','2×12, 3×8 ou 4×6.']},
 proporcao:{title:'Proporção e relações multiplicativas',why:'Reconhecer como duas quantidades variam juntas e usar comparação, equivalência e método unitário antes de formalizar a regra de três.',materials:'Tiras de papel, blocos, copos medidores e tabela.',steps:['Apresente uma receita: 2 copos de água para 1 medida de suco.','Construa barras que mostrem a relação 2 para 1.','Monte uma tabela para 1, 2, 3 e 4 medidas.','Encontre primeiro o valor de uma unidade e depois generalize.'],questions:['O que deve permanecer igual para manter o sabor?','Se dobramos uma quantidade, o que ocorre com a outra?'],pitfall:'Não aplique regra de três mecanicamente. Verifique se a relação é proporcional e faz sentido.',activities:[['Receita','1 medida usa 3 copos de água. Quantos copos usam 4 medidas?'],['Tabela','2 cadernos custam R$ 18. Quanto custam 1, 3 e 5?'],['Escala','2 km no mapa correspondem a 1 cm. O que representam 3 cm?'],['Desafio','Crie uma situação proporcional e explique o valor unitário.']],answers:['12 copos.','R$ 9, R$ 27 e R$ 45.','6 km.','Resposta pessoal: explicitar a razão constante.']},
 prefisica:{title:'Equilíbrio e pré-álgebra',why:'Entender igualdade como equivalência entre dois lados e preparar o raciocínio algébrico por meio de incógnitas.',materials:'Cabide ou régua apoiada, copos iguais, objetos de mesmo peso e cartões.',steps:['Monte uma balança improvisada com recipientes nas extremidades de um cabide.','Coloque quantidades iguais e observe o equilíbrio.','Retire a mesma quantidade dos dois lados e observe.','Substitua uma quantidade desconhecida por um cartão e descubra seu valor.'],questions:['O sinal de igual significa “vem a resposta” ou “os lados têm o mesmo valor”?','O que ocorre ao retirar a mesma quantidade dos dois lados?'],pitfall:'Não trate o sinal de igual apenas como marcador do resultado. Ele expressa equivalência.',activities:[['Equilíbrio','Complete: 7 + 5 = 10 + __.'],['Incógnita','Descubra x: x + 4 = 11.'],['Operação inversa','Se 9 + 6 = 15, quanto é 15 − 6?'],['Desafio','Crie uma igualdade verdadeira com um número escondido.']],answers:['2.','x = 7.','9.','Exemplo: x + 3 = 8 + 2; x = 7.']},
 geotempo:{title:'Tempo e geometria espacial',why:'Desenvolver leitura de relógio, cálculo de duração e visualização de sólidos por propriedades observáveis.',materials:'Relógio de papel com ponteiros, calendário, caixas, latas, bolas e blocos.',steps:['Mova o ponteiro dos minutos em intervalos de cinco e descreva as mudanças.','Marque início e fim de uma rotina em uma linha do tempo.','Compare objetos por faces, superfícies curvas, vértices e arestas.','Investigue quais sólidos rolam, empilham ou deslizam e justifique.'],questions:['Por que uma volta do ponteiro dos minutos representa uma hora?','Como calcular duração sem subtrair apenas os algarismos do relógio?'],pitfall:'Não ensine duração como subtração simples dos números do relógio. Use linha do tempo e intervalos.',activities:[['Duração','Uma aula começa às 8h35 e termina às 9h20. Quanto dura?'],['Planejamento','Um filme de 1h45 começa às 14h30. Quando termina?'],['Sólidos','Compare uma caixa, uma lata e uma bola. Quais rolam ou têm vértices?'],['Desafio','Desenhe um sólido com 6 faces, 12 arestas e 8 vértices.']],answers:['45 minutos.','16h15.','Caixa: faces planas e vértices; lata: superfície curva e duas bases; bola: superfície curva, sem vértices.','Cubo ou paralelepípedo.']},
 foundations:{title:'Construção do pensamento matemático',why:'Desenvolver classificação, comparação, padrões, contagem, composição, ordenação, sistema decimal, estimativa e resolução de problemas.',materials:'Botões, tampinhas, brinquedos, cartões, barbante, dados, papel quadriculado e reta numérica.',steps:['Apresente um problema concreto e peça que a criança observe antes de responder.','Convide-a a classificar, comparar, agrupar ou representar.','Peça que desenhe o que fez e explique como o desenho representa a situação.','Proponha uma situação diferente para verificar se consegue transferir a ideia.'],questions:['O que você observou?','Como sabe que sua organização funciona?','Existe outra maneira de representar?','A regra funciona em outro exemplo?'],pitfall:'Não confunda rapidez com compreensão. Valorize justificativas, representações alternativas e revisão.',activities:[['Classificar','Separe objetos por dois critérios diferentes e explique.'],['Padrões','Continue: 2, 5, 8, 11, __, __.'],['Compor','Mostre três maneiras de formar 12.'],['Problema','Distribua 18 peças igualmente entre 3 crianças. Quantas para cada?']],answers:['Resposta pessoal; critério consistente.','14 e 17; soma-se 3.','10+2; 6+6; 5+4+3.','6 peças para cada; 6+6+6=18.']}
};
function appendPaifessorGuide(id){
 let d=paifessorLessons[id];const root=document.getElementById('appContainer');if(!d||!root||root.querySelector('.paifessor-teaching-guide'))return;if(id==='foundations'){const u=foundationUnits[foundationState.unit];d={...d,why:u.goal,steps:[u.concrete,u.pictorial,u.abstract],questions:[u.question],pitfall:'Não entregue a resposta imediatamente. Peça que a criança explique como pensou e teste a mesma ideia em outro exemplo.',activities:[[u.activity,u.choices.map((v,i)=>String.fromCharCode(65+i)+') '+v).join(' · ')],['Desafio de transferência',u.challenge]],answers:[u.choices[u.answer],u.explain]};}
 root.insertAdjacentHTML('beforeend',`<section class="paifessor-teaching-guide">
 <div class="paifessor-guide-heading"><div><span class="paifessor-kicker">MODO PAIFESSOR · GUIA DE CONDUÇÃO</span><h2>Como ensinar este conteúdo</h2><p>Prepare a experiência antes de chamar as meninas para a atividade.</p></div><span class="paifessor-guide-mark">✦</span></div>
 <div class="paifessor-guide-why"><strong>O que elas precisam compreender</strong><p>${d.why}</p></div>
 <div class="paifessor-guide-columns"><article><span class="paifessor-kicker">MATERIAIS SIMPLES</span><p>${d.materials}</p></article><article><span class="paifessor-kicker">PERGUNTAS PARA GUIAR</span><ul>${d.questions.map(q=>'<li>'+q+'</li>').join('')}</ul></article></div>
 <div class="paifessor-guide-steps"><span class="paifessor-kicker">ROTEIRO DA AULA</span><ol>${d.steps.map((s,i)=>'<li><b>'+String(i+1).padStart(2,'0')+'</b><span>'+s+'</span></li>').join('')}</ol></div>
 <div class="paifessor-guide-pitfall"><strong>Atenção a este erro comum</strong><p>${d.pitfall}</p></div>
 <div class="paifessor-print-actions"><div><strong>Leve a aula para o papel</strong><span>Atividades e gabarito comentado em documentos separados.</span></div><button onclick="printPaifessorMaterial('${id}','activities')">Imprimir atividades ↗</button><button class="secondary" onclick="printPaifessorMaterial('${id}','answers')">Imprimir gabarito ↗</button></div>
 <button class="paifessor-prepared-toggle" onclick="toggleLessonPrepared('${id}')">${appState.lessonsPrepared[id]?'✓ Aula marcada como preparada':'Marcar esta aula como preparada'}</button></section>`);
}
function toggleLessonPrepared(id){appState.lessonsPrepared[id]=!appState.lessonsPrepared[id];saveState();const b=document.querySelector('.paifessor-prepared-toggle');if(b)b.textContent=appState.lessonsPrepared[id]?'✓ Aula marcada como preparada':'Marcar esta aula como preparada';}
function printPaifessorMaterial(id,kind){
 const d=paifessorLessons[id];if(!d)return;const answer=kind==='answers';
 let title=d.title,rows=answer?d.answers:d.activities.map(x=>x[0]+': '+x[1]),intro='';
 if(id==='foundations'){
  const unit=foundationUnits[foundationState.unit];title=unit.title;
  rows=answer?[unit.choices[unit.answer],unit.explain,'Desafio: '+unit.challenge]:[unit.activity,...unit.choices.map((choice,i)=>String.fromCharCode(65+i)+') '+choice),'Desafio: '+unit.challenge];
  intro='Unidade '+String(unit.n).padStart(2,'0')+' · '+unit.goal;
 }
 const sections=rows.map((v,i)=>'<section class="exercise"><h3>'+(i+1)+'. '+(answer?'Resolução comentada':'Atividade')+'</h3><p>'+v+'</p><div class="lines"></div></section>').join('');
 const w=window.open('','_blank','width=900,height=750');if(!w){showToast('Permita a abertura de janelas para imprimir o material.','warn');return;}
 w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>'+title+'</title><style>*{box-sizing:border-box}body{font:15px Arial;color:#17233b;max-width:780px;margin:35px auto;padding:0 24px;line-height:1.55}header{border-bottom:3px solid #0f9b83;padding-bottom:16px;margin-bottom:24px}h1{font-size:26px;margin:5px 0}h2{font-size:18px;color:#087b6b}.meta{font-size:12px;color:#66738a}.student{display:flex;gap:25px;margin:20px 0}.student span{flex:1;border-bottom:1px solid #9aa6b5;padding-bottom:5px}.exercise{break-inside:avoid;border:1px solid #dce4ed;border-radius:12px;padding:14px 16px;margin:14px 0}.exercise h3{font-size:15px;margin:0 0 8px}.exercise p{margin:0}.lines{min-height:'+(answer?'45px':'95px')+';margin-top:12px;background:repeating-linear-gradient(to bottom,transparent 0,transparent 27px,#e6ebf1 28px)}footer{margin-top:28px;border-top:1px solid #dce4ed;padding-top:12px;color:#66738a;font-size:11px}@media print{body{margin:15mm auto;padding:0}.exercise{break-inside:avoid}}</style></head><body><header><div class="meta">PAIFESSOR · MATEMÁTICA COM COMPREENSÃO</div><h1>'+title+'</h1><h2>'+(answer?'Gabarito comentado':'Caderno de atividades')+'</h2><div class="meta">'+intro+'</div></header><div class="student"><span>Nome:</span><span>Data:</span></div>'+sections+'<footer>Paifessor — Ensinar o caminho é mais importante do que entregar a resposta.</footer><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>');w.document.close();
}
const paifessorRenderers=[['decimal',renderDecimalModule],['subtracao',renderSubtracaoModule],['multiplicacao',renderMultiplicacaoModule],['proporcao',renderProporcaoModule],['prefisica',renderPreFisicaModule],['geotempo',renderGeoTempoModule],['foundations',renderFoundationsModule]];
paifessorRenderers.forEach(([id,fn])=>{const wrapped=function(){fn();appendPaifessorGuide(id);};if(id==='decimal')renderDecimalModule=wrapped;else if(id==='subtracao')renderSubtracaoModule=wrapped;else if(id==='multiplicacao')renderMultiplicacaoModule=wrapped;else if(id==='proporcao')renderProporcaoModule=wrapped;else if(id==='prefisica')renderPreFisicaModule=wrapped;else if(id==='geotempo')renderGeoTempoModule=wrapped;else renderFoundationsModule=wrapped;});
