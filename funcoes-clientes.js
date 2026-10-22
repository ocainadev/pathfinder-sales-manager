// Funções de comandas (contas abertas por cliente)

const PREFIXO_COMANDA = 'comanda_';
const PREFIXO_ANTIGO = 'comprador_';

/**
 * Monta o objeto de uma comanda a partir do conteúdo salvo.
 * @param {string} nome
 * @param {Object} dados
 * @returns {{ nome: string, itens: Object, criadaEm: string, atualizadaEm: string }}
 */
function normalizarComanda(nome, dados = {}) {
    const agora = new Date().toISOString();
    const avulsos = Array.isArray(dados.avulsos)
        ? dados.avulsos.map(avulso => ({
            id: avulso.id || gerarIdAvulso(),
            nome: String(avulso.nome || 'Item avulso'),
            preco: Number(avulso.preco) || 0,
            quantidade: Number(avulso.quantidade) || 0
        }))
        : [];

    return {
        nome: dados.nome || nome,
        itens: dados.itens && typeof dados.itens === 'object' ? dados.itens : {},
        avulsos,
        criadaEm: dados.criadaEm || agora,
        atualizadaEm: dados.atualizadaEm || dados.criadaEm || agora
    };
}

/**
 * Lista as comandas abertas, da mais recente para a mais antiga.
 * @returns {Array<{ nome: string, itens: Object, criadaEm: string, atualizadaEm: string }>}
 */
function listarComandas() {
    return Object.keys(localStorage)
        .filter(chave => chave.startsWith(PREFIXO_COMANDA))
        .map(chave => {
            try {
                const dados = JSON.parse(localStorage.getItem(chave)) || {};
                return normalizarComanda(chave.slice(PREFIXO_COMANDA.length), dados);
            } catch (erro) {
                console.warn(`Não foi possível ler ${chave}`, erro);
                return null;
            }
        })
        .filter(Boolean)
        .sort((a, b) => new Date(b.atualizadaEm) - new Date(a.atualizadaEm));
}

/**
 * Busca uma comanda pelo nome do cliente.
 * @param {string} nome
 * @returns {{ nome: string, itens: Object, criadaEm: string, atualizadaEm: string } | null}
 */
function obterComanda(nome) {
    if (!nome) {
        return null;
    }

    const bruto = localStorage.getItem(`${PREFIXO_COMANDA}${nome}`);
    if (!bruto) {
        return null;
    }

    try {
        return normalizarComanda(nome, JSON.parse(bruto));
    } catch (erro) {
        console.warn(`Não foi possível ler a comanda de ${nome}`, erro);
        return null;
    }
}

/**
 * Salva uma comanda mantendo a data de criação original.
 * @param {{ nome: string, itens: Object, criadaEm?: string }} comanda
 * @returns {{ nome: string, itens: Object, criadaEm: string, atualizadaEm: string }}
 */
function salvarComanda(comanda) {
    const existente = obterComanda(comanda.nome);
    const agora = new Date().toISOString();

    const dados = {
        nome: comanda.nome,
        itens: comanda.itens || {},
        avulsos: Array.isArray(comanda.avulsos) ? comanda.avulsos : [],
        criadaEm: comanda.criadaEm || existente?.criadaEm || agora,
        atualizadaEm: agora
    };

    localStorage.setItem(`${PREFIXO_COMANDA}${dados.nome}`, JSON.stringify(dados));
    return dados;
}

/**
 * Remove uma comanda do armazenamento.
 * @param {string} nome
 */
function removerComanda(nome) {
    localStorage.removeItem(`${PREFIXO_COMANDA}${nome}`);
}

/**
 * Calcula o total de uma comanda (itens fixos + valores personalizados).
 * @param {{ itens: Object, avulsos?: Array }} comanda
 * @returns {number}
 */
function calcularTotalComanda(comanda) {
    return calcularTotalItens(comanda?.itens || {})
        + calcularTotalAvulsos(comanda?.avulsos || []);
}

/**
 * Conta as unidades de uma comanda (itens fixos + valores personalizados).
 * @param {{ itens: Object, avulsos?: Array }} comanda
 * @returns {number}
 */
function contarItensComanda(comanda) {
    return contarItens(comanda?.itens || {})
        + contarAvulsos(comanda?.avulsos || []);
}

/**
 * Adiciona itens a uma comanda (criando-a se necessário).
 * @param {string} nome
 * @param {Object<string, number>} quantidades
 * @param {Array<{ id?: string, nome: string, preco: number, quantidade: number }>} [avulsos]
 * @returns {{ nome: string, itens: Object, avulsos: Array, criadaEm: string, atualizadaEm: string }}
 */
function adicionarItensComanda(nome, quantidades, avulsos = []) {
    const existente = obterComanda(nome);
    const itensComanda = { ...(existente?.itens || {}) };
    const avulsosComanda = [...(existente?.avulsos || [])];

    Object.entries(quantidades || {}).forEach(([itemId, quantidade]) => {
        const valor = Number(quantidade) || 0;
        if (valor <= 0) {
            return;
        }

        itensComanda[itemId] = (itensComanda[itemId] || 0) + valor;
    });

    (avulsos || []).forEach(avulso => {
        const quantidade = Number(avulso.quantidade) || 0;
        const preco = Number(avulso.preco) || 0;
        const nomeAvulso = String(avulso.nome || '').trim();

        if (!nomeAvulso || quantidade <= 0) {
            return;
        }

        const igual = avulsosComanda.find(item => {
            return item.nome.toLowerCase() === nomeAvulso.toLowerCase()
                && Number(item.preco) === preco;
        });

        if (igual) {
            igual.quantidade = (Number(igual.quantidade) || 0) + quantidade;
        } else {
            avulsosComanda.push({
                id: avulso.id || gerarIdAvulso(),
                nome: nomeAvulso,
                preco,
                quantidade
            });
        }
    });

    return salvarComanda({
        nome,
        itens: itensComanda,
        avulsos: avulsosComanda,
        criadaEm: existente?.criadaEm
    });
}

/**
 * Dá baixa na comanda: soma os itens ao caixa e remove a conta aberta.
 * @param {string} nome
 * @returns {{ nome: string, itens: Object, avulsos: Array } | null}
 */
function darBaixaComanda(nome) {
    const comanda = obterComanda(nome);
    if (!comanda) {
        return null;
    }

    adicionarAosTotais(comanda.itens);
    adicionarAvulsosAoTotais(comanda.avulsos);
    removerComanda(nome);
    return comanda;
}

/**
 * Migra as antigas "compras de comprador" para o formato de comandas.
 */
function migrarComandasAntigas() {
    if (localStorage.getItem('comandasMigradasV1')) {
        return;
    }

    Object.keys(localStorage).forEach(chave => {
        if (!chave.startsWith(PREFIXO_ANTIGO)) {
            return;
        }

        const nome = chave.slice(PREFIXO_ANTIGO.length).trim();

        try {
            const itensAntigos = JSON.parse(localStorage.getItem(chave)) || {};

            if (nome && !localStorage.getItem(`${PREFIXO_COMANDA}${nome}`)) {
                salvarComanda({ nome, itens: itensAntigos });
            }
        } catch (erro) {
            console.warn(`Não foi possível migrar ${chave}`, erro);
        }

        localStorage.removeItem(chave);
    });

    localStorage.setItem('comandasMigradasV1', 'true');
}
