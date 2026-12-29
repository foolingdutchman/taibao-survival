(() => {
  const state = {
    available: false,
    checked: false,
    capabilities: {}
  };

  window.TOY_PLATFORM = state;
  document.documentElement.dataset.toyAvailable = 'checking';

  async function initialize() {
    if (!window.toy) {
      state.checked = true;
      document.documentElement.dataset.toyAvailable = 'false';
      return state;
    }

    state.available = true;
    state.checked = true;
    document.documentElement.dataset.toyAvailable = 'true';

    const capabilities = [
      'getContainerState',
      'onPageClose',
      'getUserProfile',
      'getCloudStorage',
      'setCloudStorage',
      'submitScore',
      'getRankList',
      'share',
      'getQrCode'
    ];

    await Promise.all(capabilities.map(async ability => {
      try {
        state.capabilities[ability] = await window.toy.isSupport(ability);
      } catch {
        state.capabilities[ability] = false;
      }
    }));

    window.dispatchEvent(new CustomEvent('toyready', { detail: state }));
    return state;
  }

  state.ready = initialize();
})();
