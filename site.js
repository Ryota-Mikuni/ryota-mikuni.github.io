(() => {
  const enablePhraseWrap = () => {
    document.documentElement.classList.add("phrase-wrap");
  };

  if (customElements.get("budoux-ja")) {
    enablePhraseWrap();
    return;
  }

  customElements.whenDefined("budoux-ja").then(enablePhraseWrap).catch(() => {});
})();
