(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const pad = n => String(n).padStart(2, '0');
  const wrap = (idx, size) => ((idx % size) + size) % size;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = () => motion.matches ? 'instant' : 'smooth';

  function listen(selector, onClick) {
    for (const node of all(selector)) node.addEventListener('click', () => onClick(node));
  }

  // Each native dialog restores focus to the control that opened it.
  const menu = $('#menu');
  const toggle = $('.menu-toggle');
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'true');
    menu.showModal();
  });
  menu.addEventListener('close', () => toggle.setAttribute('aria-expanded', 'false'));
  listen('[data-close], #menu a', el => el.closest('dialog').close());
  listen('[data-roadmap]', () => $('#roadmap').showModal());
  for (const dialog of all('dialog')) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  const phone = '996503900504';
  const message = $('#chat-link');
  const copyStatus = $('#copied');
  const contactCopy = $('#inquiry .body-copy');
  const defaultCopy = contactCopy.textContent;
  listen('[data-contact]', btn => {
    const name = btn.dataset.contact;
    const price = btn.closest('.rate')?.querySelector('.price').textContent;
    const selected = name ? '«' + name + '» за ' + price + ' в месяц' : '';
    let text = name ? 'Здравствуйте! Хочу обсудить пакет ' + selected + '.' :
      'Здравствуйте! Хочу обсудить продвижение бизнеса с KULTEGIN. Помогите выбрать тариф.';
    contactCopy.textContent = defaultCopy;
    $('.chosen-plan').textContent = name ? 'Пакет ' + selected : '';
    if (btn.hasAttribute('data-assistant')) {
      const monthly = $('.addon-price').textContent.trim();
      $('.chosen-plan').textContent = 'ИИ-ассистент — ' + monthly;
      contactCopy.textContent = 'Услуга оплачивается отдельно от пакетов продвижения. Расскажите, где вам пишут клиенты и какие вопросы они задают чаще всего.';
      text = 'Здравствуйте! Хочу обсудить подключение ИИ-ассистента за ' + monthly + '.';
    }
    message.href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
    copyStatus.textContent = '';
    $('#inquiry').showModal();
  });
  listen('#copy', async () => {
    try {
      await navigator.clipboard.writeText('+' + phone);
      copyStatus.textContent = 'Номер скопирован';
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('#inquiry .person a'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = 'Номер выделен. Скопируйте его вручную.';
    }
  });

  // Reuse the same order in the portfolio rail and in the video player.
  const order = [3, 13, 4, 5, 9, 10, 11, 2, 1, 12, 8, 7, 6, 14, 15];
  const portfolio = order.map(n => films[n - 1]);
  const featured = portfolio.slice(0, 5);
  const portrait = new Set(['01','02','06','07','08','10','11','14','15']);
  const gallery = $('#gallery');
  const player = $('.film-box');
  const video = $('video');
  const error = $('.video-error');
  let film = 0;
  function showFilm(index) {
    film = wrap(index, portfolio.length);
    const data = portfolio[film];
    const base = 'assets/kultegin-' + data.number;
    $('#film-title').textContent = data.title;
    $('#film-index').textContent = 'Портфолио  /  ' + pad(film + 1) + ' из ' + portfolio.length;
    $('#original').href = data.url;
    player.classList.toggle('vertical', portrait.has(data.number));
    error.hidden = true;
    if (!player.open) player.showModal();
    video.setAttribute('aria-label', data.title);
    video.poster = base + '.webp';
    video.src = base + '.mp4';
    video.play().catch(err => {
      if (player.open && err.name !== 'AbortError' && err.name !== 'NotAllowedError') error.hidden = false;
    });
  }
  video.addEventListener('error', () => {
    if (player.open && video.hasAttribute('src')) error.hidden = false;
  });
  video.addEventListener('playing', () => { error.hidden = true; });
  player.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  });
  player.addEventListener('keydown', e => {
    if (e.target === video || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') showFilm(film - 1);
    if (e.key === 'ArrowRight') showFilm(film + 1);
  });
  listen('[data-film]', btn => showFilm(film + Number(btn.dataset.film)));

  function drawGallery() {
    const cards = document.createDocumentFragment();
    portfolio.forEach(({number, title, duration}, index) => {
      const seconds = Math.round(duration);
      const stamp = pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'film';
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-label', 'Смотреть «' + title + '», ' + stamp);
      const cover = featured.some(item => item.number === number) ? 'film-' : 'kultegin-';
      button.innerHTML = '<span class="frame"><span class="shot"><img alt="" loading="lazy" decoding="async"></span>' +
        '<span class="round"><svg aria-hidden="true"><use href="#play"/></svg></span><time></time></span>' +
        '<strong><svg aria-hidden="true"><use href="#diagonal"/></svg></strong>';
      button.querySelector('img').src = 'assets/' + cover + number + '.webp';
      button.querySelector('time').textContent = stamp;
      button.querySelector('strong').prepend(title);
      button.addEventListener('click', () => showFilm(index));
      cards.append(button);
    });
    gallery.append(cards);
  }
  drawGallery();
  listen('[data-slide]', btn => {
    const delta = Number(btn.dataset.slide);
    const step = gallery.children[1].offsetLeft - gallery.children[0].offsetLeft;
    const end = gallery.scrollWidth - gallery.clientWidth;
    const x = gallery.scrollLeft;
    let next = x + delta * step;
    if (delta === 1 && x >= end - 2) next = 0;
    if (delta === -1 && x <= 2) next = end;
    gallery.scrollTo({left:next, behavior:smooth()});
  });
  listen('#show-all', btn => {
    const expanded = gallery.classList.toggle('all');
    btn.setAttribute('aria-expanded', String(expanded));
    btn.firstElementChild.textContent = expanded ? 'Свернуть' : 'Все 15 работ';
    $('.gallery-controls').hidden = expanded;
    gallery.scrollLeft = 0;
    if (!expanded) $('#portfolio').scrollIntoView({behavior:'instant'});
  });

  // The featured frames change only on request. The first frame is preloaded.
  let scene = 0;
  let frameToken = 0;
  const frames = [$('.scene')];
  function getFrame(index) {
    if (!frames[index]) {
      const image = new Image();
      image.alt = '';
      image.className = 'scene';
      image.dataset.id = featured[index].number;
      image.src = 'assets/film-' + image.dataset.id + '.webp';
      $('.backdrop').append(image);
      frames[index] = image;
    }
    return frames[index];
  }
  async function changeScene(delta) {
    const token = ++frameToken;
    scene = wrap(scene + delta, featured.length);
    const image = getFrame(scene);
    $('#scene-name').textContent = featured[scene].title;
    $('#active-scene').textContent = pad(scene + 1);
    $('.bar span').style.transform = 'scaleX(' + ((scene + 1) / featured.length) + ')';
    try { await image.decode(); } catch { return; }
    if (token !== frameToken) return;
    frames.forEach(frame => frame.classList.toggle('current', frame === image));
  }
  listen('[data-scene]', btn => changeScene(Number(btn.dataset.scene)));
  listen('[data-featured]', () => showFilm(scene));
  let touchOrigin;
  $('.hero').addEventListener('touchstart', e => {
    touchOrigin = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  $('.hero').addEventListener('touchend', e => {
    if (!touchOrigin || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - touchOrigin.clientX;
    const dy = e.changedTouches[0].clientY - touchOrigin.clientY;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 1.8 * Math.abs(dy)) changeScene(dx < 0 ? 1 : -1);
    touchOrigin = null;
  }, {passive:true});

  // Local scripted example. No messages or visitor data leave the page.
  const scenarios = {
    ru: {
      name: 'Ася', label: 'Пример диалога',
      note: 'Демонстрация. Сообщения никуда не отправляются.',
      hello: 'Здравствуйте! Я Ася. Чем могу помочь?',
      pairs: [
        ['Записаться на встречу', 'Хочу записаться на встречу.', 'Конечно. В какой день вам удобно? Уточню время у менеджера и попрошу его подтвердить встречу.'],
        ['Уточнить цену', 'Сколько это стоит?', 'Подскажите, какой вариант вас интересует. Я найду цену в прайс-листе, а если нужен расчёт, подключу менеджера.'],
        ['Связаться с менеджером', 'Хочу поговорить с менеджером.', 'Передам ваш вопрос вместе с историей диалога. Вам удобнее продолжить здесь или по телефону?']
      ]
    },
    ky: {
      name: 'Ася', label: 'Маектин мисалы',
      note: 'Бул мисал гана. Билдирүүлөр эч жакка жөнөтүлбөйт.',
      hello: 'Саламатсызбы! Мен Асямын. Кандай жардам бере алам?',
      pairs: [
        ['Жолугушууга жазылуу', 'Жолугушууга жазылайын дедим эле.', 'Албетте. Кайсы күн сизге ыңгайлуу? Менеджерден убактысын тактап, жолугушууну ырастоону суранам.'],
        ['Баасын билүү', 'Баасы канча?', 'Кайсы вариант сизди кызыктырат? Баасын тизмеден карап берем. Эгер эсептөө керек болсо, менеджерге кайрылам.'],
        ['Менеджерге кайрылуу', 'Менеджер менен сүйлөшкүм келет.', 'Сурооңузду маектин тарыхы менен кошо менеджерге өткөрөм. Бул жерден сүйлөшкөн ыңгайлуубу же телефон аркылуубы?']
      ]
    }
  };
  let example = 0;
  function demo(lang, index) {
    example = index;
    const data = scenarios[lang];
    $('#demo').lang = lang;
    $('#bot-name').textContent = data.name;
    $('#demo-label').textContent = data.label;
    $('#demo-note').textContent = data.note;
    all('[data-lang]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
    const [,question,answer] = data.pairs[index];
    const messages = [data.hello,question,answer].map((text,n) => {
      const item = document.createElement('p');
      if (n === 1) item.className = 'question';
      item.textContent = text;
      return item;
    });
    $('.thread').replaceChildren(...messages);
    const buttons = data.pairs.flatMap(([title], n) => {
      if (n === index) return [];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = title;
      btn.addEventListener('click', e => {
        demo(lang, n);
        if (e.detail === 0) $('.prompts button').focus({preventScroll:true});
      });
      return [btn];
    });
    $('.prompts').replaceChildren(...buttons);
  }
  listen('[data-lang]', btn => demo(btn.dataset.lang, example));
  demo('ru', 0);

  if ('IntersectionObserver' in window && !motion.matches) {
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const item of entries) {
        if (item.isIntersecting) {
          item.target.classList.add('ready');
          observer.unobserve(item.target);
        }
      }
    }, {rootMargin:'0px 0px 35px 0px'});
    all('.reveal').forEach(element => reveal.observe(element));
  }
})();
