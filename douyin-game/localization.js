(() => {
  let dictionary = window.GAME_TEXT_DATA;
  if (location.protocol !== 'file:' && location.protocol !== 'about:') {
    const request = new XMLHttpRequest();
    try {
      request.open('GET', 'game-text.json', false);
      request.send();
      if (request.status >= 200 && request.status < 300 && request.responseText) {
        dictionary = JSON.parse(request.responseText);
      }
    } catch (error) {
      if (!dictionary) throw error;
    }
  }

  if (!dictionary) throw new Error('Game text data is unavailable.');
  const resolve = (key) => key.split('.').reduce((value, part) => value?.[part], dictionary);

  window.GAME_TEXT = dictionary;
  window.tr = (key, params = {}) => {
    const value = resolve(key);
    if (value === undefined) throw new Error(`Missing text key: ${key}`);
    if (typeof value !== 'string') return value;
    return value.replace(/\{(\w+)\}/g, (match, name) => {
      if (!(name in params)) throw new Error(`Missing text parameter "${name}" for ${key}`);
      return String(params[name]);
    });
  };
})();
