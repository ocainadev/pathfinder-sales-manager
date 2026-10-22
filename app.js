// Inicialização das páginas e componentes compartilhados de venda

let vendaEmAndamento = false;

/* ============================================================
   Componentes compartilhados
   ============================================================ */

/**
 * Liga os botões de +/− de uma grade de produtos (uma única vez).
 * @param {string} containerId
 * @param {(itemId: string, delta: number) => void} aoAlterar
 * @returns {HTMLElement | null}
 */
function prepararGrade(containerId, aoAlterar) {
    const container = document.getElementById(containerId);
    if (!container) {
        return null;
    }

    if (container.dataset.controlesLigados !== 'true') {
        container.dataset.controlesLigados = 'true';

        container.addEventListener('click', evento => {
            const botao = evento.target.closest('button[data-action]');
            if (!botao) {
                return;
            }

            const { action, id } = botao.dataset;
            if (action === 'inc') {
                aoAlterar(id, 1);
            } else if (action === 'dec') {
                aoAlterar(id, -1);
            }
        });
    }

    return container;
}

/**
 * Desenha os cards de produtos com as quantidades do carrinho.
 * @param {string | HTMLElement} container
 * @param {Object<string, number>} carrinho
 */
function renderizarGrade(container, carrinho) {
    const elemento = typeof container === 'string' ? document.getElementById(container) : container;
    if (!elemento) {
        return;
    }

    const ativo = document.activeElement;
    const foco = ativo && elemento.contains(ativo) && ativo.dataset.action && ativo.dataset.id
        ? { action: ativo.dataset.action, id: ativo.dataset.id }
        : null;

    elemento.innerHTML = itens.map(item => {
        const quantidade = carrinho[item.id] || 0;

        return `
            <article class="product-card">
                <div class="product-top">
                    <h3 class="product-name">${escaparHTML(item.nome)}</h3>
                    <span class="price-badge">${formatarMoeda(item.preco)}</span>
                </div>
                <div class="stepper">
                    <button type="button" class="step-btn" data-action="dec" data-id="${item.id}"
                        aria-label="Remover uma unidade de ${escaparHTML(item.nome)}">−</button>
                    <span class="qty">${quantidade}</span>
                    <button type="button" class="step-btn step-btn-add" data-action="inc" data-id="${item.id}"
                        aria-label="Adicionar uma unidade de ${escaparHTML(item.nome)}">+</button>
                </div>
            </article>
        `;
    }).join('');

    if (foco) {
        const botao = elemento.querySelector(`button[data-action="${foco.action}"][data-id="${foco.id}"]`);
        botao?.focus({ preventScroll: true });
    }
}

/**
 * Ajusta a quantidade de um item no carrinho.
 * @param {Object<string, number>} carrinho
 * @param {string} itemId
 * @param {number} delta
 */
function ajustarCarrinho(carrinho, itemId, delta) {
    const quantidade = Math.max(0, (carrinho[itemId] || 0) + delta);

    if (quantidade === 0) {
        delete carrinho[itemId];
    } else {
        carrinho[itemId] = quantidade;
    }
}

/**
 * Atualiza o total e a contagem de itens do carrinho na tela.
 * @param {Object<string, number>} carrinho
 * @param {Array<{ preco: number, quantidade: number }>} [avulsos]
 */
function atualizarResumoVenda(carrinho, avulsos = []) {
    const total = calcularTotalItens(carrinho) + calcularTotalAvulsos(avulsos);
    const quantidade = contarItens(carrinho) + contarAvulsos(avulsos);

    const totalElemento = document.getElementById('carrinho-total');
    if (totalElemento) {
        totalElemento.textContent = formatarMoeda(total);
    }

    const itensElemento = document.getElementById('carrinho-itens');
    if (itensElemento) {
        itensElemento.textContent = String(quantidade);
    }
}

/**
 * Renderiza a lista de itens com valor personalizado.
 * @param {string} containerId
 * @param {Array<{ id: string, nome: string, preco: number, quantidade: number }>} avulsos
 */
function renderizarAvulsos(containerId, avulsos) {
    const container = document.getElementById(containerId);
    if (!container) {
        return;
    }

    if (!avulsos.length) {
        container.innerHTML = '<p class="hint">Nenhum valor personalizado adicionado.</p>';
        return;
    }

    container.innerHTML = `
        <ul class="avulso-list">
            ${avulsos.map(avulso => `
                <li class="avulso-row">
                    <div class="avulso-info">
                        <strong>${escaparHTML(avulso.nome)}</strong>
                        <span>${avulso.quantidade} × ${formatarMoeda(avulso.preco)}</span>
                    </div>
                    <span class="avulso-total">${formatarMoeda(avulso.quantidade * avulso.preco)}</span>
                    <button type="button" class="btn btn-danger-ghost btn-sm" data-remover-avulso="${escaparHTML(avulso.id)}">Remover</button>
                </li>
            `).join('')}
        </ul>
    `;
}

/**
 * Abre o diálogo para criar um item com valor personalizado.
 * @returns {Promise<{ id: string, nome: string, preco: number, quantidade: number } | null>}
 */
function pedirItemAvulso() {
    return new Promise(resolve => {
        const suportaDialogo = typeof document.createElement('dialog').showModal === 'function';

        if (!suportaDialogo) {
            const nome = window.prompt('Descrição do item:');
            const valor = window.prompt('Valor unitário (R$):');
            const quantidade = window.prompt('Quantidade:', '1');
            const preco = converterValorMonetario(valor);

            if (!nome || Number.isNaN(preco) || preco <= 0) {
                resolve(null);
                return;
            }

            resolve({
                id: gerarIdAvulso(),
                nome: nome.trim(),
                preco,
                quantidade: Math.max(1, parseInt(quantidade, 10) || 1)
            });
            return;
        }

        const dialog = document.createElement('dialog');
        dialog.className = 'modal';

        const form = document.createElement('form');
        form.className = 'modal-card';

        const titulo = document.createElement('h2');
        titulo.textContent = 'Valor personalizado';

        const subtitulo = document.createElement('p');
        subtitulo.className = 'modal-sub';
        subtitulo.textContent = 'Use para itens sem preço fixo, como a massa que sobrou.';

        const campoNome = document.createElement('label');
        campoNome.className = 'field';
        campoNome.innerHTML = `
            <span class="field-label">Descrição</span>
            <input class="input" type="text" placeholder="Ex.: Massa" autocomplete="off" required>
        `;

        const grade = document.createElement('div');
        grade.className = 'form-grid';

        const campoValor = document.createElement('label');
        campoValor.className = 'field';
        campoValor.innerHTML = `
            <span class="field-label">Valor unitário (R$)</span>
            <input class="input" type="text" inputmode="decimal" placeholder="0,00" autocomplete="off" required>
        `;

        const campoQuantidade = document.createElement('label');
        campoQuantidade.className = 'field';
        campoQuantidade.innerHTML = `
            <span class="field-label">Quantidade</span>
            <input class="input" type="number" min="1" step="1" value="1" inputmode="numeric" required>
        `;

        grade.append(campoValor, campoQuantidade);

        const acoes = document.createElement('div');
        acoes.className = 'modal-actions';

        const cancelar = document.createElement('button');
        cancelar.type = 'button';
        cancelar.className = 'btn btn-ghost';
        cancelar.textContent = 'Cancelar';

        const adicionar = document.createElement('button');
        adicionar.type = 'submit';
        adicionar.className = 'btn btn-primary';
        adicionar.textContent = 'Adicionar';

        acoes.append(cancelar, adicionar);
        form.append(titulo, subtitulo, campoNome, grade, acoes);
        dialog.append(form);

        const inputNome = campoNome.querySelector('input');
        const inputValor = campoValor.querySelector('input');
        const inputQuantidade = campoQuantidade.querySelector('input');

        let resolvido = false;
        const finalizar = valor => {
            if (resolvido) {
                return;
            }
            resolvido = true;
            resolve(valor);
        };

        cancelar.addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', evento => {
            if (evento.target === dialog) {
                dialog.close();
            }
        });
        dialog.addEventListener('close', () => {
            finalizar(null);
            dialog.remove();
        });

        form.addEventListener('submit', evento => {
            evento.preventDefault();

            const nome = inputNome.value.trim();
            const preco = converterValorMonetario(inputValor.value);
            const quantidade = parseInt(inputQuantidade.value, 10);

            if (!nome) {
                mostrarToast('Informe a descrição do item.', 'erro');
                return;
            }

            if (Number.isNaN(preco) || preco <= 0) {
                mostrarToast('Informe um valor maior que zero.', 'erro');
                return;
            }

            if (!Number.isInteger(quantidade) || quantidade < 1) {
                mostrarToast('Informe uma quantidade válida.', 'erro');
                return;
            }

            finalizar({
                id: gerarIdAvulso(),
                nome,
                preco,
                quantidade
            });
            dialog.close();
        });

        document.body.append(dialog);
        dialog.showModal();
        inputNome.focus();
    });
}

/**
 * Liga o botão de adicionar e a remoção de itens com valor personalizado.
 * @param {Array<{ id: string }>} avulsos
 * @param {() => void} aoAtualizar
 */
function prepararSecaoAvulsos(avulsos, aoAtualizar) {
    document.getElementById('btn-novo-avulso')?.addEventListener('click', async () => {
        const novo = await pedirItemAvulso();
        if (!novo) {
            return;
        }

        const existente = avulsos.find(avulso => {
            return avulso.nome.toLowerCase() === novo.nome.toLowerCase()
                && Number(avulso.preco) === Number(novo.preco);
        });

        if (existente) {
            existente.quantidade += novo.quantidade;
        } else {
            avulsos.push(novo);
        }

        aoAtualizar();
    });

    document.getElementById('avulsos-lista')?.addEventListener('click', evento => {
        const botao = evento.target.closest('[data-remover-avulso]');
        if (!botao) {
            return;
        }

        const indice = avulsos.findIndex(avulso => avulso.id === botao.dataset.removerAvulso);
        if (indice < 0) {
            return;
        }

        avulsos.splice(indice, 1);
        aoAtualizar();
    });
}

/* ============================================================
   Dashboard (index.html)
   ============================================================ */

/**
 * Renderiza a lista de comandas abertas e os indicadores relacionados.
 */
function renderizarComandas() {
    const container = document.getElementById('comandas-lista');
    if (!container) {
        return;
    }

    const comandas = listarComandas();
    let totalEmComandas = 0;

    comandas.forEach(comanda => {
        totalEmComandas += calcularTotalComanda(comanda);
    });

    const statValor = document.getElementById('stat-comandas-valor');
    if (statValor) {
        statValor.textContent = formatarMoeda(totalEmComandas);
    }

    const statQuantidade = document.getElementById('stat-comandas-qtd');
    if (statQuantidade) {
        statQuantidade.textContent = String(comandas.length);
    }

    if (!comandas.length) {
        container.innerHTML = `
            <p class="empty-state">Nenhuma comanda aberta no momento. Lance uma venda com cliente para criar uma comanda.</p>
        `;
        return;
    }

    container.innerHTML = `
        <ul class="comanda-list">
            ${comandas.map(comanda => {
                const quantidade = contarItensComanda(comanda);
                const total = calcularTotalComanda(comanda);
                const data = formatarDataCurta(comanda.criadaEm);

                return `
                    <li class="comanda-row">
                        <span class="comanda-avatar" aria-hidden="true">${escaparHTML(iniciais(comanda.nome))}</span>
                        <div class="comanda-info">
                            <strong>${escaparHTML(comanda.nome)}</strong>
                            <span>${quantidade} ${quantidade === 1 ? 'item' : 'itens'}${data ? ` · aberta em ${data}` : ''}</span>
                        </div>
                        <span class="comanda-total">${formatarMoeda(total)}</span>
                        <div class="comanda-actions">
                            <a class="btn btn-ghost btn-sm" href="comanda.html?nome=${encodeURIComponent(comanda.nome)}">Abrir</a>
                            <button type="button" class="btn btn-soft btn-sm" data-baixa="${escaparHTML(comanda.nome)}">Dar baixa</button>
                        </div>
                    </li>
                `;
            }).join('')}
        </ul>
    `;
}

/**
 * Limpa todos os dados do aplicativo após confirmação.
 */
async function resetarDados() {
    const confirmado = await confirmarAcao({
        titulo: 'Resetar dados',
        mensagem: 'Todos os totais do caixa e as comandas abertas serão apagados. Esta ação não pode ser desfeita.',
        textoConfirmar: 'Resetar',
        perigo: true
    });

    if (!confirmado) {
        return;
    }

    itens.forEach(item => {
        localStorage.removeItem(item.id);
    });

    Object.keys(localStorage)
        .filter(chave => chave.startsWith('comanda_'))
        .forEach(chave => localStorage.removeItem(chave));

    localStorage.removeItem(CHAVE_AVULSOS);
    localStorage.removeItem('comandasMigradasV1');
    localStorage.removeItem('compradoresCarregados');

    window.location.reload();
}

/**
 * Inicializa o dashboard de caixa.
 */
function initDashboard() {
    migrarComandasAntigas();
    consumirFlash();
    renderizarResumoCaixa();
    renderizarComandas();

    document.getElementById('btn-resetar')?.addEventListener('click', resetarDados);

    window.addEventListener('pageshow', evento => {
        if (evento.persisted) {
            renderizarResumoCaixa();
            renderizarComandas();
        }
    });

    const lista = document.getElementById('comandas-lista');
    if (!lista) {
        return;
    }

    lista.addEventListener('click', async evento => {
        const botao = evento.target.closest('[data-baixa]');
        if (!botao) {
            return;
        }

        const nome = botao.dataset.baixa;
        const comanda = obterComanda(nome);

        if (!comanda) {
            renderizarComandas();
            return;
        }

        const total = calcularTotalComanda(comanda);
        const confirmado = await confirmarAcao({
            titulo: 'Dar baixa na comanda',
            mensagem: `A comanda de ${nome} (${formatarMoeda(total)}) será somada ao caixa e encerrada.`,
            textoConfirmar: 'Dar baixa'
        });

        if (!confirmado) {
            return;
        }

        darBaixaComanda(nome);
        renderizarComandas();
        renderizarResumoCaixa();
        mostrarToast(`Baixa realizada: ${nome} — ${formatarMoeda(total)}.`, 'ok');
    });
}

/* ============================================================
   Nova venda (nova-venda.html)
   ============================================================ */

/**
 * Atualiza o select de comandas abertas, mantendo/definindo a seleção.
 * @param {string} [selecionado]
 */
function atualizarSelectComandas(selecionado) {
    const select = document.getElementById('comanda-select');
    if (!select) {
        return;
    }

    const alvo = selecionado ?? select.value;
    select.innerHTML = '<option value="">-- Selecione --</option>';

    listarComandas().forEach(comanda => {
        const option = document.createElement('option');
        option.value = comanda.nome;
        option.textContent = comanda.nome;
        select.appendChild(option);
    });

    if (alvo) {
        const existe = Array.from(select.options).some(option => option.value === alvo);
        if (!existe) {
            const option = document.createElement('option');
            option.value = alvo;
            option.textContent = alvo;
            select.appendChild(option);
        }
        select.value = alvo;
    }

    atualizarInfoComanda();
}

/**
 * Mostra o resumo da comanda selecionada.
 */
function atualizarInfoComanda() {
    const select = document.getElementById('comanda-select');
    const info = document.getElementById('comanda-atual-info');
    if (!select || !info) {
        return;
    }

    const nome = select.value;
    if (!nome) {
        info.textContent = 'Selecione ou cadastre o cliente desta venda.';
        return;
    }

    const comanda = obterComanda(nome);
    if (!comanda) {
        info.textContent = 'Uma nova comanda será criada ao finalizar a venda.';
        return;
    }

    const quantidade = contarItensComanda(comanda);
    const total = calcularTotalComanda(comanda);
    info.textContent = `Comanda atual: ${formatarMoeda(total)} · ${quantidade} ${quantidade === 1 ? 'item' : 'itens'}.`;
}

/**
 * Alterna a interface entre venda rápida e comanda.
 */
function atualizarModoVenda() {
    const selecionado = document.querySelector('input[name="modo-venda"]:checked');
    const modo = selecionado ? selecionado.value : 'rapida';

    const blocoComanda = document.getElementById('bloco-comanda');
    if (blocoComanda) {
        blocoComanda.hidden = modo !== 'comanda';
    }

    const botaoFinalizar = document.getElementById('btn-finalizar');
    if (botaoFinalizar) {
        botaoFinalizar.textContent = modo === 'comanda' ? 'Lançar na comanda' : 'Finalizar venda';
    }

    const destino = document.getElementById('checkout-destino');
    if (destino) {
        destino.textContent = modo === 'comanda'
            ? 'Os itens serão marcados na comanda do cliente.'
            : 'A venda entra direto no caixa.';
    }
}

/**
 * Finaliza a venda atual (rápida ou em comanda).
 * @param {Object<string, number>} carrinho
 * @param {Array<{ nome: string, preco: number, quantidade: number }>} [avulsos]
 */
function finalizarVenda(carrinho, avulsos = []) {
    if (vendaEmAndamento) {
        return;
    }

    const quantidades = {};

    Object.entries(carrinho).forEach(([itemId, quantidade]) => {
        if (quantidade > 0) {
            quantidades[itemId] = quantidade;
        }
    });

    const linhasAvulsas = avulsos.filter(avulso => avulso.quantidade > 0);
    const temItens = Object.keys(quantidades).length > 0 || linhasAvulsas.length > 0;

    if (!temItens) {
        mostrarToast('Adicione pelo menos um item à venda.', 'erro');
        return;
    }

    const total = calcularTotalItens(quantidades) + calcularTotalAvulsos(linhasAvulsas);
    const selecionado = document.querySelector('input[name="modo-venda"]:checked');
    const modo = selecionado ? selecionado.value : 'rapida';

    if (modo === 'rapida') {
        vendaEmAndamento = true;
        adicionarAosTotais(quantidades);
        adicionarAvulsosAoTotais(linhasAvulsas);
        definirFlash(`Venda rápida registrada — ${formatarMoeda(total)}.`, 'ok');
        window.location.href = 'index.html';
        return;
    }

    const select = document.getElementById('comanda-select');
    const nome = (select?.value || '').trim();

    if (!nome) {
        mostrarToast('Selecione ou cadastre o cliente desta venda.', 'erro');
        return;
    }

    adicionarItensComanda(nome, quantidades, linhasAvulsas);
    vendaEmAndamento = true;
    definirFlash(`Comanda de ${nome} atualizada — ${formatarMoeda(total)}.`, 'ok');
    window.location.href = 'index.html';
}

/**
 * Inicializa a tela de lançamento de venda.
 */
function initNovaVenda() {
    migrarComandasAntigas();
    consumirFlash();

    const carrinho = {};
    const avulsos = [];

    const atualizarAvulsos = () => {
        renderizarAvulsos('avulsos-lista', avulsos);
        atualizarResumoVenda(carrinho, avulsos);
    };

    prepararGrade('venda-container', (itemId, delta) => {
        ajustarCarrinho(carrinho, itemId, delta);
        renderizarGrade('venda-container', carrinho);
        atualizarResumoVenda(carrinho, avulsos);
    });

    renderizarGrade('venda-container', carrinho);
    renderizarAvulsos('avulsos-lista', avulsos);
    atualizarResumoVenda(carrinho, avulsos);
    prepararSecaoAvulsos(avulsos, atualizarAvulsos);
    atualizarSelectComandas();
    atualizarModoVenda();

    document.querySelectorAll('input[name="modo-venda"]').forEach(radio => {
        radio.addEventListener('change', atualizarModoVenda);
    });

    document.getElementById('comanda-select')?.addEventListener('change', atualizarInfoComanda);

    const dialog = document.getElementById('dialog-cliente');
    const botaoNovo = document.getElementById('btn-novo-cliente');
    const formulario = document.getElementById('form-cliente');
    const inputNome = document.getElementById('nome-cliente');

    botaoNovo?.addEventListener('click', () => {
        if (!dialog || !inputNome) {
            return;
        }

        inputNome.value = '';
        dialog.showModal();
        inputNome.focus();
    });

    formulario?.addEventListener('submit', evento => {
        evento.preventDefault();

        const nome = inputNome.value.trim();
        if (!nome) {
            mostrarToast('Informe o nome do cliente.', 'erro');
            return;
        }

        const existente = listarComandas().find(comanda => {
            return comanda.nome.toLowerCase() === nome.toLowerCase();
        });

        const alvo = existente ? existente.nome : nome;
        atualizarSelectComandas(alvo);
        dialog.close();
        mostrarToast(
            existente
                ? `Comanda de ${alvo} selecionada.`
                : `Cliente ${alvo} adicionado. A comanda será criada ao finalizar.`,
            'ok'
        );
    });

    dialog?.querySelectorAll('[data-fechar-dialogo]').forEach(botao => {
        botao.addEventListener('click', () => dialog.close());
    });

    dialog?.addEventListener('click', evento => {
        if (evento.target === dialog) {
            dialog.close();
        }
    });

    document.getElementById('btn-limpar')?.addEventListener('click', () => {
        Object.keys(carrinho).forEach(itemId => delete carrinho[itemId]);
        avulsos.splice(0, avulsos.length);
        renderizarGrade('venda-container', carrinho);
        renderizarAvulsos('avulsos-lista', avulsos);
        atualizarResumoVenda(carrinho, avulsos);
    });

    document.getElementById('btn-finalizar')?.addEventListener('click', () => {
        finalizarVenda(carrinho, avulsos);
    });

    window.addEventListener('pageshow', evento => {
        if (!evento.persisted) {
            return;
        }

        Object.keys(carrinho).forEach(itemId => delete carrinho[itemId]);
        avulsos.splice(0, avulsos.length);
        renderizarGrade('venda-container', carrinho);
        renderizarAvulsos('avulsos-lista', avulsos);
        atualizarResumoVenda(carrinho, avulsos);
        atualizarSelectComandas();
        vendaEmAndamento = false;
    });
}

/* ============================================================
   Comanda (comanda.html)
   ============================================================ */

/**
 * Atualiza a descrição da comanda no cabeçalho.
 * @param {string} nome
 */
function atualizarMetaComanda(nome) {
    const meta = document.getElementById('comanda-meta');
    const comanda = obterComanda(nome);

    if (!meta || !comanda) {
        return;
    }

    const quantidade = contarItensComanda(comanda);
    const data = formatarDataCurta(comanda.criadaEm);

    meta.textContent = `${quantidade} ${quantidade === 1 ? 'item' : 'itens'} na comanda`
        + (data ? ` · aberta em ${data}` : '');
}

/**
 * Inicializa a tela de detalhe de uma comanda aberta.
 */
function initComanda() {
    migrarComandasAntigas();
    consumirFlash();

    const nome = new URLSearchParams(window.location.search).get('nome') || '';
    const comanda = obterComanda(nome);

    const conteudo = document.getElementById('comanda-conteudo');
    const vazio = document.getElementById('comanda-inexistente');
    const titulo = document.getElementById('comanda-titulo');
    const meta = document.getElementById('comanda-meta');

    if (!comanda) {
        if (conteudo) {
            conteudo.hidden = true;
        }
        if (vazio) {
            vazio.hidden = false;
        }
        if (titulo) {
            titulo.textContent = 'Comanda não encontrada';
        }
        if (meta) {
            meta.textContent = 'A comanda pode ter sido encerrada ou o link está incorreto.';
        }
        return;
    }

    if (titulo) {
        titulo.textContent = `Comanda de ${comanda.nome}`;
    }
    document.title = `Comanda de ${comanda.nome} · Pathfinder`;

    const carrinho = { ...comanda.itens };
    const avulsos = [...(comanda.avulsos || [])];

    const salvarEstado = () => {
        const atual = obterComanda(nome);
        if (atual) {
            salvarComanda({
                nome,
                itens: { ...carrinho },
                avulsos: [...avulsos],
                criadaEm: atual.criadaEm
            });
        }

        renderizarGrade('comanda-container', carrinho);
        renderizarAvulsos('avulsos-lista', avulsos);
        atualizarResumoVenda(carrinho, avulsos);
        atualizarMetaComanda(nome);
    };

    prepararGrade('comanda-container', (itemId, delta) => {
        ajustarCarrinho(carrinho, itemId, delta);
        salvarEstado();
    });

    renderizarGrade('comanda-container', carrinho);
    renderizarAvulsos('avulsos-lista', avulsos);
    atualizarResumoVenda(carrinho, avulsos);
    atualizarMetaComanda(nome);
    prepararSecaoAvulsos(avulsos, salvarEstado);

    document.getElementById('btn-baixa')?.addEventListener('click', async () => {
        const total = calcularTotalComanda({ itens: carrinho, avulsos });
        const confirmado = await confirmarAcao({
            titulo: 'Dar baixa na comanda',
            mensagem: `A comanda de ${comanda.nome} (${formatarMoeda(total)}) será somada ao caixa e encerrada.`,
            textoConfirmar: 'Dar baixa'
        });

        if (!confirmado) {
            return;
        }

        darBaixaComanda(nome);
        definirFlash(`Baixa realizada: ${comanda.nome} — ${formatarMoeda(total)}.`, 'ok');
        window.location.href = 'index.html';
    });

    window.addEventListener('pageshow', evento => {
        if (evento.persisted) {
            window.location.reload();
        }
    });
}
