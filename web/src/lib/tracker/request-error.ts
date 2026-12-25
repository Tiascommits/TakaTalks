import { MAX_ENTRIES_PER_USER } from "./limits";

/**
 * What to tell someone when a tracker request fails, by HTTP status. `null` means
 * the request never got an answer (offline, timeout).
 */
export function requestErrorMessage(status: number | null): { en: string; bn: string } {
  if (status === 429) {
    return {
      en: "Too many saves in a short time. Wait a minute, then try again.",
      bn: "অল্প সময়ে অনেকবার সেভ হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
    };
  }
  if (status === 409) {
    return {
      en: `You've reached the limit of ${MAX_ENTRIES_PER_USER} entries here. Delete old ones to add more.`,
      bn: `এখানে সর্বোচ্চ ${MAX_ENTRIES_PER_USER}টি এন্ট্রি রাখা যায়। নতুন যোগ করতে পুরনো কয়েকটি মুছে ফেলুন।`,
    };
  }
  if (status === 400) {
    return {
      en: "The server did not accept these values. Check each field and try again.",
      bn: "সার্ভার এই মানগুলো নেয়নি। প্রতিটি ঘর দেখে আবার চেষ্টা করুন।",
    };
  }
  if (status === null) {
    return {
      en: "Couldn't reach TakaTalks. Check your connection and try again.",
      bn: "TakaTalks-এ পৌঁছানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।",
    };
  }
  return {
    en: "Something went wrong on our side. Your change was not saved. Try again in a few minutes.",
    bn: "আমাদের দিকে সমস্যা হয়েছে, পরিবর্তনটি সেভ হয়নি। কয়েক মিনিট পরে আবার চেষ্টা করুন।",
  };
}

/** POSTs JSON and never throws: null on success, else the API's error code ("offline" when no answer came). */
export async function postForErrorCode(url: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return null;
    return (await res.json().catch(() => null))?.error ?? "failed";
  } catch {
    return "offline";
  }
}
