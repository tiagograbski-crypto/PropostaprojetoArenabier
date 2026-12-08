/**
 * Gerador nativo de BR Code Pix Estático com valor definido (EMV QRCPS-MPM / Bacen)
 * Compatível com todos os apps bancários brasileiros sem dependência externa.
 */

function normalizeAscii(text = "", maxLength = 25) {
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .\-/]/g, "")
    .trim()
    .toUpperCase()
    .slice(0, maxLength);
}

function sanitizeTxId(txid = "***") {
  if (!txid || txid === "***") return "***";
  const clean = String(txid)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 25);
  return clean || "***";
}

function formatEMV(id, value) {
  const str = String(value);
  const length = String(str.length).padStart(2, "0");
  return `${id}${length}${str}`;
}

function crc16CCITT(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      crc =
        (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Gera a string Pix Copia e Cola (e payload para o QR Code).
 *
 * @param {Object} params
 * @param {string} params.pixKey       Chave Pix exata (CNPJ só dígitos, e-mail, EVP ou telefone +5549...)
 * @param {string} params.merchantName Nome do recebedor (máx. 25 chars, sem acento)
 * @param {string} params.merchantCity Cidade do recebedor (máx. 15 chars, sem acento)
 * @param {number} params.amount       Valor em reais (ex: 55, 99, 260)
 * @param {string} [params.txid]       Identificador alfanumérico (máx. 25 chars, ex: 'PASS55')
 * @param {string} [params.description] Descrição curta opcional (máx. 25 chars)
 * @returns {string} Payload BR Code válido com CRC16
 */
export function buildPixPayload({
  pixKey,
  merchantName,
  merchantCity,
  amount,
  txid = "***",
  description = "",
}) {
  const key = String(pixKey || "").trim();
  if (!key) throw new Error("Chave Pix obrigatória em eventConfig.pix.key");

  const name = normalizeAscii(merchantName || "ARENA BIER 1973", 25);
  const city = normalizeAscii(merchantCity || "CHAPECO", 15);
  const cleanTxId = sanitizeTxId(txid);
  const cleanDesc = description ? normalizeAscii(description, 25) : "";

  let merchantAccount = formatEMV("00", "br.gov.bcb.pix") + formatEMV("01", key);

  if (cleanDesc && merchantAccount.length + cleanDesc.length + 4 <= 99) {
    merchantAccount += formatEMV("02", cleanDesc);
  }

  let payload =
    formatEMV("00", "01") +
    formatEMV("26", merchantAccount) +
    formatEMV("52", "0000") +
    formatEMV("53", "986");

  const numericAmount = Number(amount);
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    payload += formatEMV("54", numericAmount.toFixed(2));
  }

  payload +=
    formatEMV("58", "BR") +
    formatEMV("59", name) +
    formatEMV("60", city) +
    formatEMV("62", formatEMV("05", cleanTxId)) +
    "6304";

  return payload + crc16CCITT(payload);
}

export function buildPixTxId(txPrefix = "PASS", promoterRef = "") {
  const prefix = sanitizeTxId(txPrefix || "PASS");
  const ref = sanitizeTxId(promoterRef);
  if (!ref || ref === "***") return prefix.slice(0, 25);
  return `${prefix}${ref}`.slice(0, 25);
}

export { normalizeAscii, sanitizeTxId };
