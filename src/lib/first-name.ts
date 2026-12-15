// The short name we call a client by in copy ("Brandon has the PDF").
// A title is not a name: "Mr Derick" stays "Mr Derick", never "Mr".
const TITLES = /^(mr|mrs|ms|miss|mx|dr|prof|rev|sir|madam|mme|sra?|srta)\.?$/i;

export function clientFirstName(name: string | null | undefined): string | null {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  if (TITLES.test(parts[0])) return parts.length > 1 ? parts.slice(0, 2).join(' ') : parts[0];
  return parts[0];
}
