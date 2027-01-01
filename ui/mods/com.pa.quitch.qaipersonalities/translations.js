// Must run from global_mod_list: a scene list loads after the game has cached some
// translated text. Without Mod Translations the game's own text stays.
(function () {
  var translations = window.ModTranslations;

  if (!translations || !_.isFunction(translations.register)) {
    return;
  }

  try {
    translations.register("com.pa.quitch.qaipersonalities", {
      languages: [
        "de",
        "es-ES",
        "fr",
        "it",
        "ja",
        "ko",
        "nl",
        "pl-PL",
        "ru",
        "zh-CN",
        "zh-TW",
      ],
    });
  } catch (e) {
    console.error(
      "Penchant AI: translations not registered: " + ((e && e.message) || e)
    );
  }
})();
