// Funções do caixa: totais por item e resumo de vendas

/**
 * Lê do localStorage a quantidade vendida de cada item.
 * @returns {Object<string, number>}
 */
function lerTotaisItens() {
    const totais = {};

    itens.forEach(item => {
        totais[item.id] = parseInt(localStorage.getItem(item.id), 10) || 0;
    });

    return totais;
}

/**
 * Soma quantidades ao total do caixa.
 * @param {Object<string, number>} quantidades
 */
function adicionarAosTotais(quantidades) {
    Object.entries(quantidades || {}).forEach(([itemId, quantidade]) => {
        const valor = Number(quantidade) || 0;
        if (!itens.some(item => item.id === itemId) || valor <= 0) {
            return;
        }

        const atual = parseInt(localStorage.getItem(itemId), 10) || 0;
        localStorage.setItem(itemId, String(atual + valor));
    });
}

/**
 * Calcula o valor total de um conjunto de quantidades.
 * @param {Object<string, number>} quantidades
 * @returns {number}
 */
function calcularTotalItens(quantidades) {
    return itens.reduce((total, item) => {
        const quantidade = Number((quantidades || {})[item.id]) || 0;
        return total + quantidade * item.preco;
    }, 0);
}

/**
 * Conta quantas unidades existem em um conjunto de quantidades.
 * @param {Object<string, number>} quantidades
 * @returns {number}
 */
function contarItens(quantidades) {
    return Object.values(quantidades || {}).reduce((total, quantidade) => {
        return total + (Number(quantidade) || 0);
    }, 0);
}

/**
 * Calcula o valor total de uma lista de itens com valor personalizado.
 * @param {Array<{ preco: number, quantidade: number }>} avulsos
 * @returns {number}
 */
function calcularTotalAvulsos(avulsos) {
    return (avulsos || []).reduce((total, avulso) => {
        return total + (Number(avulso.quantidade) || 0) * (Number(avulso.preco) || 0);
    }, 0);
}

/**
 * Conta as unidades de uma lista de itens com valor personalizado.
 * @param {Array<{ quantidade: number }>} avulsos
 * @returns {number}
 */
function contarAvulsos(avulsos) {
    return (avulsos || []).reduce((total, avulso) => {
        return total + (Number(avulso.quantidade) || 0);
    }, 0);
}

const CHAVE_AVULSOS = 'vendas_avulsas';

/**
 * Lê os itens com valor personalizado já contabilizados no caixa.
 * @returns {Array<{ id: string, nome: string, preco: number, quantidade: number, criadaEm: string }>}
 */
function lerAvulsosCaixa() {
    try {
        const dados = JSON.parse(localStorage.getItem(CHAVE_AVULSOS)) || [];
        if (!Array.isArray(dados)) {
            return [];
        }

        return dados.map(avulso => ({
            id: avulso.id || gerarIdAvulso(),
            nome: String(avulso.nome || 'Item avulso'),
            preco: Number(avulso.preco) || 0,
            quantidade: Number(avulso.quantidade) || 0,
            criadaEm: avulso.criadaEm || ''
        }));
    } catch (erro) {
        console.warn('Não foi possível ler os itens avulsos do caixa', erro);
        return [];
    }
}

/**
 * Registra itens com valor personalizado no caixa.
 * @param {Array<{ nome: string, preco: number, quantidade: number }>} avulsos
 */
function adicionarAvulsosAoTotais(avulsos) {
    const validos = (avulsos || [])
        .map(avulso => ({
            id: avulso.id || gerarIdAvulso(),
            nome: String(avulso.nome || '').trim(),
            preco: Number(avulso.preco) || 0,
            quantidade: Number(avulso.quantidade) || 0,
            criadaEm: avulso.criadaEm || new Date().toISOString()
        }))
        .filter(avulso => avulso.nome && avulso.quantidade > 0 && avulso.preco >= 0);

    if (!validos.length) {
        return;
    }

    const atuais = lerAvulsosCaixa();
    localStorage.setItem(CHAVE_AVULSOS, JSON.stringify([...atuais, ...validos]));
}

/**
 * Renderiza a tabela de resumo por item e os indicadores do caixa.
 */
function renderizarResumoCaixa() {
    const tabelaBody = document.getElementById('tabela-vendas');
    const totais = lerTotaisItens();

    let totalGeral = 0;
    let totalItens = 0;
    let linhas = '';

    itens.forEach(item => {
        const quantidade = totais[item.id] || 0;
        const subtotal = quantidade * item.preco;

        totalGeral += subtotal;
        totalItens += quantidade;

        linhas += `
            <tr${quantidade === 0 ? ' class="row-empty"' : ''}>
                <td>${escaparHTML(item.nome)}</td>
                <td>${quantidade}</td>
                <td>${formatarMoeda(subtotal)}</td>
            </tr>
        `;
    });

    const avulsosAgrupados = new Map();

    lerAvulsosCaixa().forEach(avulso => {
        const chave = `${avulso.nome.toLowerCase()}||${avulso.preco}`;
        const agrupado = avulsosAgrupados.get(chave) || {
            nome: avulso.nome,
            preco: avulso.preco,
            quantidade: 0
        };

        agrupado.quantidade += avulso.quantidade;
        avulsosAgrupados.set(chave, agrupado);
    });

    avulsosAgrupados.forEach(avulso => {
        const subtotal = avulso.quantidade * avulso.preco;

        totalGeral += subtotal;
        totalItens += avulso.quantidade;

        linhas += `
            <tr>
                <td>
                    ${escaparHTML(avulso.nome)}
                    <span class="tag-avulso">${formatarMoeda(avulso.preco)} un.</span>
                </td>
                <td>${avulso.quantidade}</td>
                <td>${formatarMoeda(subtotal)}</td>
            </tr>
        `;
    });

    if (tabelaBody) {
        tabelaBody.innerHTML = linhas;
    }

    const totalGeralElemento = document.getElementById('totalGeral');
    if (totalGeralElemento) {
        totalGeralElemento.textContent = formatarMoeda(totalGeral);
    }

    const statTotal = document.getElementById('stat-total');
    if (statTotal) {
        statTotal.textContent = formatarMoeda(totalGeral);
    }

    const statItens = document.getElementById('stat-itens');
    if (statItens) {
        statItens.textContent = String(totalItens);
    }
}
