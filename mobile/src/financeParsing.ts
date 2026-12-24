export type ParsedPayment = { name: string; amount: number; kind: 'expense' | 'income'; category: string };

const asciiDigits = (value: string) => value.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - '٠'.charCodeAt(0)));

function parseMoney(value: string) {
  const normalized = asciiDigits(value).replace(/٬/g, '').replace(/,/g, '').replace(/٫/g, '.').replace(/[^0-9.]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 10_000_000 ? parsed : null;
}

export function parsePaymentText(raw: string): ParsedPayment | null {
  const text = asciiDigits(raw).replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const cue = /(شراء|عملية|خصم|مدفوع|دفع|إيداع|ايداع|حوالة|استلام|purchase|payment|spent|debit|credited|received|deposit|transfer)/i;
  if (!cue.test(text)) return null;
  const income = /(إيداع|ايداع|حوالة واردة|استلام|تمت إضافة|credited|received|deposit|incoming transfer)/i.test(text);
  const explicit = text.match(/(?:مبلغ|بقيمة|amount|for)\s*[:：]?\s*([0-9][0-9,٬٫.]*)/i)
    || text.match(/([0-9][0-9,٬٫.]*)\s*(?:SAR|ر\.س|ريال(?:\s*سعودي)?|﷼)/i)
    || text.match(/(?:SAR|ر\.س|ريال(?:\s*سعودي)?|﷼)\s*([0-9][0-9,٬٫.]*)/i);
  const amount = explicit ? parseMoney(explicit[1]) : null;
  if (!amount) return null;
  const merchant = text.match(/(?:لدى|عند|في|من|at|from)\s+([^،,.;]+)/i)?.[1]?.trim();
  const name = merchant && merchant.length < 64
    ? merchant
    : (text.replace(/(?:مبلغ|بقيمة|amount|for)\s*[:：]?\s*[0-9][0-9,٬٫.]*/i, ' ')
      .replace(/[0-9][0-9,٬٫.]*\s*(?:SAR|ر\.س|ريال|﷼)?/gi, ' ')
      .replace(/(شراء|عملية|تم الخصم|خصم مبلغ|دفع|purchase|payment|spent|debit|إيداع|ايداع|حوالة|استلام)/gi, ' ')
      .replace(/\s+/g, ' ').trim().slice(0, 60)) || (income ? 'دخل من رسالة البنك' : 'مصروف من رسالة البنك');
  const category = /(قهوة|مقهى|مطعم|طعام|coffee|cafe|restaurant|food)/i.test(text) ? 'طعام'
    : /(بنزين|وقود|تاكسي|نقل|fuel|petrol|taxi|transport)/i.test(text) ? 'مواصلات'
      : /(صيدلية|مستشفى|طبيب|pharmacy|hospital|clinic)/i.test(text) ? 'صحة'
        : /(فاتورة|كهرباء|ماء|اتصالات|bill|utility)/i.test(text) ? 'فواتير'
          : 'تسوق';
  return { name: name || (income ? 'دخل من رسالة البنك' : 'مصروف من رسالة البنك'), amount, kind: income ? 'income' : 'expense', category };
}

export function parseReceiptText(raw: string): { name: string; amount: number; category: string } | null {
  const lines = asciiDigits(raw).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return null;
  const totalLine = lines.find((line) => /(الإجمالي|الاجمالي|المجموع|المطلوب|الإجمالي شامل|total|grand total|amount due)/i.test(line));
  const moneyPattern = /(?:SAR|ر\.س|ريال(?:\s*سعودي)?|﷼)?\s*([0-9][0-9,٬٫.]*)\s*(?:SAR|ر\.س|ريال(?:\s*سعودي)?|﷼)?/i;
  const candidates = (totalLine ? [totalLine, ...lines.filter((line) => line !== totalLine)] : lines)
    .map((line, order) => ({ order, amount: parseMoney(line.match(moneyPattern)?.[1] || '') }))
    .filter((item): item is { order: number; amount: number } => item.amount !== null && item.amount < 1_000_000);
  if (!candidates.length) return null;
  const amount = candidates[0].amount;
  const name = lines.find((line) => !moneyPattern.test(line) && !/(ضريبة|vat|tax|الإجمالي|الاجمالي|المجموع|شكرا|فاتورة|invoice|receipt)/i.test(line))?.slice(0, 60) || 'فاتورة مصورة';
  const category = /(قهوة|مقهى|مطعم|coffee|cafe|restaurant)/i.test(raw) ? 'طعام'
    : /(بنزين|وقود|fuel|petrol)/i.test(raw) ? 'مواصلات'
      : /(صيدلية|مستشفى|pharmacy|hospital)/i.test(raw) ? 'صحة'
        : /(سوبرماركت|بقالة|grocery|market)/i.test(raw) ? 'منزل' : 'تسوق';
  return { name, amount, category };
}
