// Variáveis Globais
let categoriasData = {};
let respostas = {};

document.addEventListener("DOMContentLoaded", () => {
    // Busca os dados do JSON com tratamento de erro
    fetch("categorias.json")
    .then(res => {
        if (!res.ok) throw new Error("Falha ao carregar arquivo de dados.");
        return res.json();
    })
    .then(data => {
        categoriasData = data;
        
        // Recupera progresso do LocalStorage
        const salvos = localStorage.getItem("oscar2026_palpites");
        if(salvos) {
            try {
                respostas = JSON.parse(salvos);
            } catch(e) {
                console.error("Erro ao ler dados salvos:", e);
                respostas = {};
            }
        }

        criarCards();
        atualizarProgresso();
        atualizarEstatisticas();
        
        // Garante que o texto informativo esteja correto ao carregar
        const bulkInfo = document.getElementById("bulkInfo");
        if(bulkInfo) {
            bulkInfo.textContent = "Aplica automaticamente em todas as categorias técnicas";
            bulkInfo.style.color = "var(--muted)";
            bulkInfo.style.fontWeight = "400";
        }
    })
    .catch(err => {
        console.error(err);
        document.getElementById("progressText").innerText = "Erro ao carregar os dados.";
    });
});

/**
 * Cria os cards das categorias na tela principal
 */
function criarCards(){
    const container = document.getElementById("categoriasContainer");
    const bulkSelect = document.getElementById("bulkSelect");
    const filmesSet = new Set();
    
    container.innerHTML = "";
    bulkSelect.innerHTML = '<option value="">Selecione um filme...</option>';

    if (!categoriasData || Object.keys(categoriasData).length === 0) return;

    // Categorias que contêm PESSOAS (não filmes)
    const categoriasComPessoas = [
        "Ator",
        "Atriz",
        "Ator Coadjuvante",
        "Atriz Coadjuvante",
        "Direção"
    ];

    for(let cat in categoriasData){
        // Coleta filmes para o select de Bulk Vote (excluindo categorias de pessoas)
        if(!categoriasComPessoas.includes(cat)) {
            categoriasData[cat].forEach(op => {
                // Extrai o nome do filme (antes do " - " se existir)
                const nomeFilme = op.split(" - ")[0].trim();
                if(nomeFilme) filmesSet.add(nomeFilme);
            });
        }

        const card = document.createElement("div");
        card.className = "card" + (respostas[cat] ? " selected" : "");
        card.dataset.categoria = cat; 
        card.onclick = () => abrirModal(cat);

        const palpite = respostas[cat] || "Clique para escolher";
        card.innerHTML = `<h3>${cat}</h3><p>${palpite}</p>`;
        container.appendChild(card);
    }

    // Popula o select de voto em massa em ordem alfabética
    Array.from(filmesSet).sort().forEach(filme => {
        const opt = document.createElement("option");
        opt.value = filme;
        opt.textContent = filme;
        bulkSelect.appendChild(opt);
    });
}

/**
 * Abre o modal de seleção
 */
function abrirModal(categoria){
    const modal = document.getElementById("modal");
    const containerOpcoes = document.getElementById("modalOpcoes");
    
    modal.style.display = "flex";
    document.getElementById("modalTitulo").innerText = categoria;
    containerOpcoes.innerHTML = "";
    containerOpcoes.scrollTop = 0; // Garante que comece no topo

    // OPÇÕES DA CATEGORIA
    categoriasData[categoria].forEach(op => {
        const btn = document.createElement("button");
        const isSelected = respostas[categoria] === op;
        
        btn.innerText = (isSelected ? "✓ " : "") + op;
        if(isSelected) {
            btn.style.borderColor = "var(--accent)";
            btn.style.color = "var(--accent)";
        }

        btn.onclick = () => selecionarOpcao(categoria, op);
        containerOpcoes.appendChild(btn);
    });

    // RODAPÉ COM BOTÕES (fora do scroll)
    const modalContent = document.querySelector(".modal-content");
    
    // Remove rodapé anterior se existir
    const footerAntigo = modalContent.querySelector(".modal-footer");
    if(footerAntigo) footerAntigo.remove();
    
    const footer = document.createElement("div");
    footer.className = "modal-footer";
    
    // BOTÃO ALEATÓRIO
    const btnRandom = document.createElement("button");
    btnRandom.className = "btn-random";
    btnRandom.innerHTML = "🎲 Estou com Sorte";
    btnRandom.onclick = () => {
        const lista = categoriasData[categoria];
        const sorteado = lista[Math.floor(Math.random() * lista.length)];
        selecionarOpcao(categoria, sorteado);
    };
    
    // BOTÃO LIMPAR
    const btnClear = document.createElement("button");
    btnClear.className = "btn-clear-modal";
    btnClear.innerHTML = "🗑️ Limpar";
    btnClear.onclick = () => limparCategoria(categoria);
    
    footer.appendChild(btnRandom);
    footer.appendChild(btnClear);
    modalContent.appendChild(footer);
}

/**
 * Salva a escolha e atualiza a interface
 */
function selecionarOpcao(categoria, valor) {
    respostas[categoria] = valor;
    localStorage.setItem("oscar2026_palpites", JSON.stringify(respostas));

    // Atualiza o card específico para evitar re-renderizar tudo
    const card = document.querySelector(`[data-categoria="${categoria}"]`);
    if(card) {
        card.querySelector("p").innerText = valor;
        card.classList.add("selected");
    }

    atualizarProgresso();
    atualizarEstatisticas();
    fecharModal();
}

function fecharModal(){
    document.getElementById("modal").style.display = "none";
}

/**
 * Abre modal de confirmação customizado
 * @param {string} titulo - Título do modal
 * @param {string} mensagem - Mensagem a ser exibida
 * @param {Function} onConfirm - Função a ser executada ao confirmar
 * @param {string} tipo - 'warning' ou 'danger' (padrão: 'warning')
 */
function abrirModalConfirm(titulo, mensagem, onConfirm, tipo = 'warning') {
    const modal = document.getElementById("modalConfirm");
    const btnOk = document.getElementById("btnConfirmOk");
    const icon = document.getElementById("confirmIcon");
    
    document.getElementById("confirmTitulo").textContent = titulo;
    document.getElementById("confirmMensagem").textContent = mensagem;
    
    // Define ícone e estilo baseado no tipo
    if(tipo === 'danger') {
        icon.textContent = "🗑️";
        btnOk.classList.add('danger');
    } else {
        icon.textContent = "⚠️";
        btnOk.classList.remove('danger');
    }
    
    // Remove listeners antigos e adiciona novo
    const novoBtnOk = btnOk.cloneNode(true);
    btnOk.parentNode.replaceChild(novoBtnOk, btnOk);
    
    novoBtnOk.onclick = () => {
        fecharModalConfirm();
        if(onConfirm) onConfirm();
    };
    
    modal.style.display = "flex";
}

function fecharModalConfirm() {
    document.getElementById("modalConfirm").style.display = "none";
}

// Fecha modal ao clicar fora
document.addEventListener('click', (e) => {
    const modalConfirm = document.getElementById("modalConfirm");
    if(e.target === modalConfirm) {
        fecharModalConfirm();
    }
    const modal = document.getElementById("modal");
    if(e.target === modal) {
        fecharModal();
    }
});

/**
 * Limpa a seleção de uma categoria específica
 */
function limparCategoria(categoria) {
    if(!respostas[categoria]) {
        alert("Esta categoria ainda não foi preenchida.");
        return;
    }
    
    delete respostas[categoria];
    localStorage.setItem("oscar2026_palpites", JSON.stringify(respostas));
    
    // Atualiza o card específico
    const card = document.querySelector(`[data-categoria="${categoria}"]`);
    if(card) {
        card.querySelector("p").innerText = "Clique para escolher";
        card.classList.remove("selected");
    }
    
    atualizarProgresso();
    atualizarEstatisticas();
    fecharModal();
}

/**
 * Atualiza a barra de progresso no topo
 */
function atualizarProgresso(){
    const total = Object.keys(categoriasData).length;
    const preenchidos = Object.keys(respostas).length;
    const pct = total === 0 ? 0 : Math.round((preenchidos/total)*100);

    const txt = document.getElementById("progressText");
    const fill = document.getElementById("progressFill");
    
    if(txt) txt.innerText = `${pct}% completo (${preenchidos}/${total})`;
    if(fill) fill.style.width = pct + "%";
}

/**
 * Painel de Estatísticas: Identifica o filme mais votado
 */
function atualizarEstatisticas() {
    const contagem = {};
    Object.values(respostas).forEach(palpite => {
        const filme = palpite.split(" - ")[0].trim();
        contagem[filme] = (contagem[filme] || 0) + 1;
    });

    const ranking = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
    const painel = document.getElementById("statsPanel");

    if(ranking.length > 0) {
        painel.innerHTML = `
            <h4>Favorito do seu Boletim</h4>
            <p>${ranking[0][0]} <span>(${ranking[0][1]} indicações)</span></p>
        `;
    } else {
        painel.innerHTML = `<p>Aguardando seus palpites...</p>`;
    }
}

/**
 * Funcionalidade: Bulk Vote (Votar em tudo de um filme)
 * Exclui categorias de atuação (Ator, Atriz, Ator Coadjuvante, Atriz Coadjuvante)
 */
function executarBulkVote() {
    const selectElement = document.getElementById("bulkSelect");
    const filmeAlvo = selectElement.value;
    
    if(!filmeAlvo) return;

    // Categorias que devem ser EXCLUÍDAS do bulk vote
    const categoriasExcluidas = [
        "Ator",
        "Atriz", 
        "Ator Coadjuvante",
        "Atriz Coadjuvante",
        "Direção" // Diretores também são pessoas
    ];

    let modificados = 0;
    for(let cat in categoriasData) {
        // Pula categorias de atuação e direção
        if(categoriasExcluidas.includes(cat)) continue;
        
        // Busca se o filme está presente nas opções desta categoria
        const encontrado = categoriasData[cat].find(opt => opt.includes(filmeAlvo));
        if(encontrado) {
            respostas[cat] = encontrado;
            modificados++;
        }
    }

    if(modificados > 0) {
        localStorage.setItem("oscar2026_palpites", JSON.stringify(respostas));
        criarCards();
        atualizarProgresso();
        atualizarEstatisticas();
        
        // Feedback visual
        const bulkInfo = document.getElementById("bulkInfo");
        const textoOriginal = "Aplica automaticamente em todas as categorias técnicas";
        bulkInfo.textContent = `✓ ${modificados} ${modificados === 1 ? 'categoria preenchida' : 'categorias preenchidas'} com "${filmeAlvo}"`;
        bulkInfo.style.color = "var(--accent)";
        bulkInfo.style.fontWeight = "600";
        
        // Reset após 3 segundos
        setTimeout(() => {
            bulkInfo.textContent = textoOriginal;
            bulkInfo.style.color = "var(--muted)";
            bulkInfo.style.fontWeight = "400";
            selectElement.selectedIndex = 0; // Reseta para a primeira opção
        }, 3000);
    } else {
        // Se não modificou nada, reseta imediatamente
        selectElement.selectedIndex = 0;
    }
}

function limparProgresso(){
    abrirModalConfirm(
        "Limpar todos os palpites",
        "Isso apagará todos os seus palpites. Deseja continuar?",
        () => {
            respostas = {};
            localStorage.removeItem("oscar2026_palpites");
            criarCards();
            atualizarProgresso();
            atualizarEstatisticas();
        },
        'danger'
    );
}

function finalizar(){
    const total = Object.keys(categoriasData).length;
    const preenchidos = Object.keys(respostas).length;
    
    if(preenchidos < total){
        abrirModalConfirm(
            "Boletim incompleto",
            `Você ainda não completou seu boletim! Faltam ${total - preenchidos} ${total - preenchidos === 1 ? 'categoria' : 'categorias'}.`,
            null, // Sem ação no confirmar, apenas aviso
            'warning'
        );
        
        // Modifica o botão OK para apenas fechar
        setTimeout(() => {
            const btnOk = document.getElementById("btnConfirmOk");
            btnOk.textContent = "Entendi";
            btnOk.onclick = fecharModalConfirm;
        }, 10);
        
        return;
    }
    gerarWord();
}

/**
 * Gera arquivo Word Premium com espaço otimizado
 */
function gerarWord(){
    const dataAtual = new Date().toLocaleDateString('pt-BR');
    const horaAtual = new Date().toLocaleTimeString('pt-BR');
    
    let conteudo = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
    <meta charset="UTF-8">
    <title>Oscar 2026 - Palpites</title>
    <!--[if gte mso 9]>
    <xml>
        <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
        </w:WordDocument>
    </xml>
    <![endif]-->
    <style>
        @page { 
            size: A4; 
            margin: 1.5cm 1.2cm;
        }
        body { 
            font-family: Calibri, Arial, sans-serif; 
            font-size: 10pt; 
            color: #1a1a1a;
            line-height: 1.3;
        }
        .header-container {
            text-align: center;
            margin-bottom: 25px;
            padding: 20px;
            background-color: #fffef7;
            border: 3px solid #d4af37;
        }
        h1 { 
            color: #000; 
            font-size: 28pt; 
            margin: 0 0 8px 0;
            font-weight: bold;
            text-transform: uppercase;
        }
        .subtitle {
            color: #d4af37;
            font-size: 13pt;
            font-weight: bold;
            margin: 8px 0;
        }
        .info-line {
            color: #666;
            font-size: 10pt;
            margin-top: 12px;
            font-weight: normal;
        }
        table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 10px;
        }
        th { 
            background-color: #1a1a1a;
            color: #ffffff; 
            padding: 12px 14px;
            font-size: 10pt; 
            border: 2px solid #000000; 
            text-align: center;
            font-weight: bold;
            text-transform: uppercase;
        }
        tr {
            page-break-inside: avoid;
        }
        tr:nth-child(even) td {
            background-color: #f9f9f9;
        }
        td { 
            border: 1px solid #cccccc; 
            padding: 10px 14px;
            vertical-align: middle;
        }
        .cat { 
            font-weight: bold;
            background-color: #f0f0f0;
            width: 28%;
            color: #1a1a1a;
            font-size: 10pt;
            text-align: left;
        }
        .palpite {
            width: 42%;
            color: #333333;
            font-size: 10pt;
            text-align: left;
        }
        .win { 
            width: 30%;
            background-color: #fffef7;
            border-left: 4px solid #d4af37;
            text-align: center;
        }
        .footer-space {
            margin-top: 25px;
            padding-top: 18px;
            border-top: 3px solid #d4af37;
            text-align: center;
        }
        .footer-text {
            color: #999999;
            font-size: 9pt;
            font-style: italic;
            margin-top: 8px;
        }
        .score-box {
            display: inline-block;
            margin-top: 12px;
            padding: 12px 30px;
            border: 3px solid #d4af37;
            background-color: #fffef7;
        }
        .score-label {
            color: #1a1a1a;
            font-size: 11pt;
            font-weight: bold;
        }
    </style>
    </head>
    <body>
        <div class="header-container">
            <h1>🏆 OSCAR 2026 🏆</h1>
            <div class="subtitle">Boletim de Palpites Oficial</div>
            <div class="info-line">
                Nome: _________________________________ | Data: ${dataAtual}
            </div>
        </div>
        
        <table border="1" cellspacing="0" cellpadding="0">
            <thead>
                <tr>
                    <th>CATEGORIA</th>
                    <th>MEU PALPITE</th>
                    <th>VENCEDOR</th>
                </tr>
            </thead>
            <tbody>
                ${Object.keys(categoriasData).map(cat => `
                    <tr>
                        <td class="cat">${cat.toUpperCase()}</td>
                        <td class="palpite">${respostas[cat] || '<em style="color: #999999;">Não preenchido</em>'}</td>
                        <td class="win">&nbsp;</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        
        <div class="footer-space">
            <div class="score-box">
                <span class="score-label">PONTUAÇÃO FINAL: ___ / ${Object.keys(categoriasData).length}</span>
            </div>
            <div class="footer-text">
                Boletim gerado em ${dataAtual} às ${horaAtual}
            </div>
        </div>
    </body></html>`;

    const blob = new Blob(['\ufeff', conteudo], {type:'application/msword'});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Oscar2026_Palpites_${dataAtual.replace(/\//g, '-')}.doc`;
    link.click();
}