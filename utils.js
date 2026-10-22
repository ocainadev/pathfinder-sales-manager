// Utilitários compartilhados de interface

const formatoMoeda = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
});

/**
 * Formata um número como moeda brasileira.
 * @param {number} valor
 * @returns {string}
 */
function formatarMoeda(valor) {
    return formatoMoeda.format(Number(valor) || 0);
}

/**
 * Escapa caracteres especiais antes de inserir texto no HTML.
 * @param {string} texto
 * @returns {string}
 */
function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[caractere]);
}

let temporizadorToast = null;

/**
 * Exibe uma mensagem rápida no rodapé da tela.
 * @param {string} mensagem
 * @param {'ok'|'erro'|'info'} [tipo]
 */
function mostrarToast(mensagem, tipo = 'ok') {
    let toast = document.getElementById('toast');

    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        document.body.appendChild(toast);
    }

    toast.textContent = mensagem;
    toast.dataset.tipo = tipo;
    toast.classList.remove('is-visible');

    // Força o navegador a reiniciar a animação
    void toast.offsetWidth;
    toast.classList.add('is-visible');

    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => {
        toast.classList.remove('is-visible');
    }, 2800);
}

/**
 * Converte um valor digitado (aceita vírgula ou ponto) em número.
 * @param {string} texto
 * @returns {number}
 */
function converterValorMonetario(texto) {
    const limpo = String(texto || '').replace(/[^\d,.-]/g, '').trim();
    if (!limpo) {
        return NaN;
    }

    if (limpo.includes(',')) {
        return Number(limpo.replace(/\./g, '').replace(',', '.'));
    }

    return Number(limpo);
}

/**
 * Gera um identificador único para itens avulsos.
 * @returns {string}
 */
function gerarIdAvulso() {
    return `avulso_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Retorna as iniciais de um nome (ex.: "Ana Souza" -> "AS").
 * @param {string} nome
 * @returns {string}
 */
function iniciais(nome) {
    const partes = String(nome).trim().split(/\s+/).filter(Boolean);
    if (!partes.length) {
        return '?';
    }

    const primeira = partes[0][0] || '';
    const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return `${primeira}${ultima}`.toUpperCase();
}

/**
 * Formata uma data ISO no padrão dd/mm.
 * @param {string} iso
 * @returns {string}
 */
function formatarDataCurta(iso) {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) {
        return '';
    }

    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

/**
 * Guarda uma mensagem para ser exibida na próxima página.
 * @param {string} mensagem
 * @param {'ok'|'erro'|'info'} [tipo]
 */
function definirFlash(mensagem, tipo = 'ok') {
    try {
        sessionStorage.setItem('flash', JSON.stringify({ mensagem, tipo }));
    } catch (erro) {
        console.warn('Não foi possível guardar a mensagem', erro);
    }
}

/**
 * Exibe (uma única vez) a mensagem guardada pela página anterior.
 */
function consumirFlash() {
    try {
        const bruto = sessionStorage.getItem('flash');
        if (!bruto) {
            return;
        }

        sessionStorage.removeItem('flash');
        const { mensagem, tipo } = JSON.parse(bruto);
        if (mensagem) {
            mostrarToast(mensagem, tipo || 'ok');
        }
    } catch (erro) {
        console.warn('Não foi possível ler a mensagem', erro);
    }
}

/**
 * Abre um diálogo de confirmação e resolve com true/false.
 * @param {{ titulo: string, mensagem: string, textoConfirmar?: string, textoCancelar?: string, perigo?: boolean }} opcoes
 * @returns {Promise<boolean>}
 */
function confirmarAcao(opcoes) {
    const {
        titulo,
        mensagem,
        textoConfirmar = 'Confirmar',
        textoCancelar = 'Cancelar',
        perigo = false
    } = opcoes;

    return new Promise(resolve => {
        const suportaDialogo = typeof document.createElement('dialog').showModal === 'function';

        if (!suportaDialogo) {
            resolve(window.confirm(`${titulo}\n\n${mensagem}`));
            return;
        }

        const dialog = document.createElement('dialog');
        dialog.className = 'modal';

        const form = document.createElement('form');
        form.className = 'modal-card';
        form.method = 'dialog';

        const heading = document.createElement('h2');
        heading.textContent = titulo;

        const texto = document.createElement('p');
        texto.className = 'modal-sub';
        texto.textContent = mensagem;

        const acoes = document.createElement('div');
        acoes.className = 'modal-actions';

        const cancelar = document.createElement('button');
        cancelar.type = 'button';
        cancelar.className = 'btn btn-ghost';
        cancelar.textContent = textoCancelar;

        const confirmar = document.createElement('button');
        confirmar.type = 'submit';
        confirmar.className = perigo ? 'btn btn-danger' : 'btn btn-primary';
        confirmar.textContent = textoConfirmar;

        acoes.append(cancelar, confirmar);
        form.append(heading, texto, acoes);
        dialog.append(form);

        let resultado = false;

        cancelar.addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', evento => {
            if (evento.target === dialog) {
                dialog.close();
            }
        });
        form.addEventListener('submit', () => {
            resultado = true;
        });
        dialog.addEventListener('close', () => {
            dialog.remove();
            resolve(resultado);
        });

        document.body.append(dialog);
        dialog.showModal();
    });
}
