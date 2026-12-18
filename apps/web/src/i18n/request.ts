import { getRequestConfig } from "next-intl/server";
import { isLocale } from "@mh/core";
import { messages } from "@mh/i18n";
export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : "fa";
  return {locale,messages:messages[locale]};
});
