import { createHash, randomInt } from 'node:crypto';

/** Sem letras e números que se confundem (0/O, 1/I/L): o código é lido e digitado no celular. */
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TAMANHO = 8;

/** Por quanto tempo o convite vale. */
export const VALIDADE_CONVITE_DIAS = 7;

/** "K7M2-QX9P": 31⁸ ≈ 850 bilhões de combinações (com o limite de tentativas, inadivinhável). */
export function gerarCodigo(): string {
  const letras = Array.from({ length: TAMANHO }, () => ALFABETO[randomInt(ALFABETO.length)]);
  return `${letras.slice(0, 4).join('')}-${letras.slice(4).join('')}`;
}

/** Maiúsculas, sem espaço nem hífen: "k7m2 qx9p" vale o mesmo que "K7M2-QX9P". */
export const normalizarCodigo = (codigo: string) => codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Só o hash fica no banco: quem lê o banco não consegue usar um convite ainda válido. */
export const hashDoCodigo = (codigo: string) =>
  createHash('sha256').update(normalizarCodigo(codigo)).digest('hex');

/** A mensagem que o autor manda pelo WhatsApp com o código. */
export function mensagemDeConvite(codigo: string): string {
  return (
    `Agora você pode cuidar do seu catálogo no NutriScan pelo celular: no app, abra Perfil, ` +
    `entre ou crie uma conta e toque em "Sou produtor". Digite o código ${codigo}. Ele vale por ` +
    `${VALIDADE_CONVITE_DIAS} dias e só pode ser usado uma vez. Mudanças de preço aparecem na ` +
    `hora; itens novos aparecem depois que eu conferir.`
  );
}

/** Link que abre a conversa no WhatsApp com a mensagem já escrita (número só com dígitos). */
export const linkWhatsapp = (numero: string, texto: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
