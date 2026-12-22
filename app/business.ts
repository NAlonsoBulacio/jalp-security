import { cache } from "react";
import { businessDefaults, contactLinks, type BusinessInfo } from "./content";
import { readSetting, writeSetting } from "./orders";

const defaults: BusinessInfo = {
  ...businessDefaults,
  transferAlias: process.env.TRANSFER_ALIAS ?? "",
  transferCbu: process.env.TRANSFER_CBU ?? "",
  transferHolder: process.env.TRANSFER_HOLDER ?? "",
  transferCuit: process.env.TRANSFER_CUIT ?? "",
  transferBank: process.env.TRANSFER_BANK ?? "",
};

/** The data saved in the admin panel over the defaults; without a database, the defaults. Read once per request. */
export const getBusiness = cache(async (): Promise<BusinessInfo> => {
  const saved = await readSetting<Partial<BusinessInfo>>("business").catch((error: unknown) => {
    console.error("[negocio] no se pudieron leer los datos guardados", error);
    return undefined;
  });
  return { ...defaults, ...saved };
});

export async function getContact() {
  return contactLinks(await getBusiness());
}

/** Bank account shown to customers who pay by transfer; empty when transfers are off. */
export async function getTransferDetails() {
  const business = await getBusiness();
  return ([
    ["Alias", business.transferAlias],
    ["CBU / CVU", business.transferCbu],
    ["Titular", business.transferHolder],
    ["CUIT", business.transferCuit],
    ["Banco", business.transferBank],
  ] as [string, string][]).filter(([, value]) => value);
}

export function saveBusiness(business: BusinessInfo) {
  return writeSetting("business", business);
}
