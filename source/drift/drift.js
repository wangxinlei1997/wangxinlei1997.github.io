(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const scenes = [
    ['island', '落日海岛', '海浪与远处的海鸥', 50],
    ['cabin', '林间小屋', '林风与鸟鸣', 51],
    ['room', '冬日壁炉', '柴火轻响', 75],
    ['meadow', '星空原野', '虫鸣与草叶沙沙声', 64],
    ['orbit', '轨道漂流', '宇航服内的气流', 52],
    ['aurora', '极光渔港', '冰湖与拍岸声', 63],
    ['rain', '枫庭听雨', '雨落枫叶与风铃', 54],
    ['ocean', '珊瑚浅海', '水下潮声与气泡', 55],
    ['dunes', '风过沙丘', '风沙与驼队脚步', 54],
    ['lake', '晨雾湖岸', '湖水与晨鸟', 46]
  ].map(([id, name, sound, center]) => ({id, name, sound, center}));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopScroll = matchMedia('(hover: hover) and (pointer: fine) and (min-height: 440px)');
  const compact = matchMedia('(max-width: 940px)');
  const orbit = $('#orbit'), motion = $('#motion');
  const stations = $('#stations'), scale = $('.scale');
  const landscape = $('.landscape'), field = $('#field'), place = $('#name');
  const speaker = $('#speaker'), hear = $('#hear'), only = $('#only');
  const watch = $('#watch'), cinema = $('#cinema'), film = $('#film');
  const compare = $('#compare'), pair = $('#pair');
  const records = [
    ['saturation', 'Saturation', 'Holizna', 'Lo-fi', '116,69,46'],
    ['edge', 'Ease into Night', 'Holizna', '轻吉他', '46,99,79'],
    ['coast', 'Letting Go Of The Past', 'Holizna', '轻钢琴', '145,86,48'],
    ['windows', 'A Glass of Rain', 'Blue Hour Trio', '爵士', '91,61,85'],
    ['glacier', 'Under the Ice', 'Polar Tapes', '氛围', '33,83,109']
  ].map(([key, title, artist, style, ink]) => ({key, title, artist, style, ink}));
  const recordBox = $('#records'), jacket = $('#jacket'), spin = $('#spin');
  const caravan = $('#caravan'), roll = $('#roll'), angles = [...document.querySelectorAll('.angles button')];
  const sync = $('#sync'), linked = $('#linked'), demo = $('#demo'), listenSync = $('#listen-sync');
  const examples = [...document.querySelectorAll('.examples button')], head = $('.peaks input');
  const fireflies = $('#fireflies'), nightMotion = $('#night-motion'), crickets = $('#crickets');
  const clockSwitch = $('#clock-switch'), clockFace = $('#clock-face');
  const chapters = [...document.querySelectorAll('.chapter')];
  const anchors = [...document.querySelectorAll('.chapters a')];
  const message = $('#feedback');
  let selected = 0, displayed = 0, onAir = false, ambientOnly = false, inOrbit = true;
  let animate = !(reduced.matches || navigator.connection?.saveData);
  let pageVisible = !document.hidden, coverVisible = true, revealing = false;
  let nightVisible = false, inNight = false, animateNight = animate, clipOwner = null;
  let current = 0, music = records[0].key;

  function icon(button, name) {
    button.querySelector('use').setAttribute('href', '#' + name);
  }

  function watchMedia(query, change) {
    if (query.addEventListener) query.addEventListener('change', change);
    else query.addListener(change);
  }

  // The silent cover and the short film have independent transports.
  function cover() {
    meter();
    const label = animate ? '暂停画面' : '播放画面';
    motion.title = label;
    motion.setAttribute('aria-label', label);
    icon(motion, animate ? 'pause' : 'play');
    if (!animate || !coverVisible || !pageVisible || cinema.open || revealing) {
      orbit.pause();
      return;
    }
    if (!orbit.src) orbit.src = './media/hello.mp4';
    orbit.muted = true;
    orbit.play().catch(error => {
      if (error.name === 'AbortError') return;
      animate = false;
      cover();
    });
  }
  orbit.addEventListener('playing', () => {
    // Hold the registered first pose through the poster dissolve. Subsequent
    // loops and resumes stay continuous, even after the tab was hidden.
    orbit.classList.add('ready');
    const fade = orbit.getAnimations?.().find(a => a.transitionProperty === 'opacity');
    if (!fade || reduced.matches) return;
    revealing = true;
    orbit.pause();
    orbit.currentTime = 0;
    const finish = () => { revealing = false; cover(); };
    fade.finished.then(finish, finish);
  }, {once:true});
  orbit.addEventListener('error', () => {
    orbit.classList.remove('ready');
    motion.hidden = true;
  });
  motion.addEventListener('click', () => { animate = !animate; cover(); });
  watchMedia(reduced, () => {
    animate = !reduced.matches && !navigator.connection?.saveData;
    animateNight = animate;
    cover();
    nightMotionState();
    viewport();
  });

  // Reuse one music element throughout a listening session. For a local HTML
  // file keep its audio on the native element to avoid file: origin silencing.
  const voices = new Map();
  let context, timer, activeBed, pendingBed, session = 0;
  const levels = $('.levels'), bars = [...levels.children];
  let meterTimer;
  // Use the decoded recording's spectrum in both HTTPS and file previews.
  // Sampling the media clock keeps the indicator in sync after a seek or loop.
  function meter() {
    clearTimeout(meterTimer);
    const key = ambientOnly ? 'orbit' : music;
    const frames = window.DriftMeters?.[key];
    const enabled = frames && animate && !reduced.matches && onAir && pageVisible &&
      coverVisible && !cinema.open && !clipOwner;
    levels.classList.toggle('live', Boolean(enabled));
    if (!enabled) return;
    const sample = voices.get(key);
    const time = sample?.audio.currentTime || 0;
    const length = frames.length / bars.length;
    const frame = Math.min(length - 1, Math.floor(time * 12)) * bars.length;
    const volume = Math.min(1, (sample?.current || 0) / .71);
    bars.forEach((bar, i) => {
      const value = parseInt(frames[frame + i], 16);
      bar.style.setProperty('--strength', (.16 + .84 * volume * value / 15).toFixed(3));
    });
    meterTimer = setTimeout(meter, 1000 / 12);
  }
  function voice(key) {
    if (voices.has(key)) return voices.get(key);
    const audio = new Audio();
    audio.preload = 'none';
    audio.loop = true;
    audio.src = './media/' + key + '.m4a';
    let gain;
    if (context) {
      gain = context.createGain();
      gain.gain.value = 0;
      context.createMediaElementSource(audio).connect(gain).connect(context.destination);
    } else audio.volume = 0;
    const item = {audio, gain, frame: 0, current: 0};
    voices.set(key, item);
    return item;
  }

  function level(item, target, milliseconds = 0) {
    cancelAnimationFrame(item.frame);
    const {audio, gain, current} = item;
    const start = performance.now();
    const tick = now => {
      const t = milliseconds ? Math.min(1, Math.max(0, (now - start) / milliseconds)) : 1;
      item.current = current + (target - current) * (.5 - .5 * Math.cos(t * Math.PI));
      if (gain) gain.gain.setTargetAtTime(item.current, context.currentTime, .012);
      else audio.volume = item.current;
      if (t < 1) item.frame = requestAnimationFrame(tick);
      else if (target === 0) audio.pause();
    };
    tick(start);
  }

  function play(item) {
    // Re-selecting a loop cancels its previous fade immediately, including
    // when play() is still waiting for enough media bytes.
    cancelAnimationFrame(item.frame);
    return item.audio.play();
  }

  function controls() {
    meter();
    const audible = onAir && !clipOwner && !cinema.open && pageVisible;
    speaker.setAttribute('aria-pressed', String(audible));
    $('#speaker-label').textContent = audible ? '关闭声音' : '开启声音';
    hear.setAttribute('aria-label', audible ? '暂停试听' : '开始试听');
    icon(hear, audible ? 'pause' : 'play');
    only.setAttribute('aria-checked', String(ambientOnly));
    $('.song').classList.toggle('quiet', ambientOnly);
    const spinning = audible && !ambientOnly;
    jacket.classList.toggle('playing', spinning);
    const verb = spinning ? '暂停' : '播放';
    jacket.setAttribute('aria-label', verb + ' ' + records[current].title);
    spin.setAttribute('aria-label', verb + '唱片');
    icon(spin, spinning ? 'pause' : 'play');
    rows.forEach((row, i) => {
      if (i === current) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
      const active = spinning && i === current;
      row.setAttribute('aria-label', (active ? '暂停 ' : '播放 ') + records[i].title + ' · ' + records[i].artist);
      icon(row, active ? 'pause' : 'play');
    });
    icon(crickets, audible && ambientOnly ? 'pause' : 'play');
    crickets.querySelector('span').textContent = audible && ambientOnly ? '暂停虫鸣' : '只听虫鸣';
  }

  function stop() {
    ++session;
    for (const item of voices.values()) level(item, 0);
    activeBed = pendingBed = null;
  }

  function failed(error, token) {
    if (token !== session || error.name === 'AbortError') return;
    stop();
    onAir = false;
    controls();
    message.textContent = '请轻点播放，开启试听。';
    message.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { message.hidden = true; }, 2600);
  }

  function changeBed() {
    if (!onAir || cinema.open || !pageVisible || clipOwner) return;
    const chapter = chapters[activeChapter];
    const key = inOrbit ? 'orbit' : inNight ? 'meadow' : chapter === sync ? shot.bed :
      chapter?.id === 'pulse' ? 'dunes' : scenes[displayed].id;
    if (key === pendingBed) return;
    if (pendingBed && pendingBed !== activeBed) level(voice(pendingBed), 0);
    pendingBed = null;
    if (key === activeBed) return;
    pendingBed = key;
    const next = voice(key), token = session;
    play(next).then(() => {
      if (token !== session || pendingBed !== key) return;
      if (activeBed) level(voice(activeBed), 0, 760);
      level(next, .76, activeBed ? 850 : 410);
      activeBed = key;
      pendingBed = null;
    }).catch(error => { if (pendingBed === key) failed(error, token); });
  }

  function melody() {
    if (ambientOnly) {
      if (voices.has(music)) level(voice(music), 0, 330);
      return;
    }
    const key = music, item = voice(key), token = session;
    play(item).then(() => {
      if (token === session && !ambientOnly && key === music) level(item, .71, 420);
    }).catch(error => { if (!ambientOnly && key === music) failed(error, token); });
  }

  function listen() {
    controls();
    if (!onAir || cinema.open || !pageVisible || clipOwner) { stop(); return; }
    message.hidden = true;
    if (!context && location.protocol !== 'file:' && window.AudioContext) {
      try { context = new AudioContext(); } catch { /* Native volume on older devices. */ }
    }
    const token = session;
    if (context?.state === 'suspended') context.resume().catch(error => failed(error, token));
    melody();
    changeBed();
  }
  function toggleSound() {
    onAir = !!clipOwner || !onAir;
    releaseClip();
    listen();
  }
  speaker.addEventListener('click', toggleSound);
  hear.addEventListener('click', toggleSound);
  only.addEventListener('click', () => {
    releaseClip();
    ambientOnly = !ambientOnly;
    listen();
  });

  // Both the dial and the record shelf control the same preview mix.
  const rows = records.map((track, i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'track-row';
    row.innerHTML = '<span class="number">0' + (i + 1) + '</span><span><b>' + track.title +
      '</b><small>' + track.artist + '</small></span><span class="genre">' + track.style +
      '</span><svg class="icon" aria-hidden="true"><use href="#play"/></svg>';
    row.addEventListener('click', () => selectRecord(i));
    $('#tracks').append(row);
    return row;
  });
  function selectRecord(index) {
    const wasPlaying = !clipOwner && onAir && !ambientOnly;
    releaseClip();
    const next = (index + records.length) % records.length;
    if (next === current && wasPlaying) { toggleSound(); return; }
    if (next !== current) {
      if (voices.has(music)) level(voice(music), 0);
      current = next;
      const track = records[current];
      music = track.key;
      const coverURL = './media/sleeves/' + music + '.webp';
      $('#label').src = $('#art').src = $('#track-cover').src = coverURL;
      $('#track-name').textContent = track.title;
      $('#track-artist').textContent = track.artist;
      $('.track').title = track.title + ' · ' + track.artist;
      recordBox.style.setProperty('--ink', track.ink);
      if (!reduced.matches && jacket.animate) {
        const sleeve = $('.sleeve');
        sleeve.getAnimations().forEach(motion => motion.cancel());
        sleeve.animate([{opacity:.35, transform:'perspective(900px) rotateY(-16deg) translateX(7%)'},
          {opacity:1, transform:'perspective(900px) rotateY(0) translateX(0)'}],
        {duration:530, easing:'cubic-bezier(.19,.79,.23,1)'});
      }
    }
    ambientOnly = false;
    onAir = true;
    listen();
  }
  spin.addEventListener('click', () => selectRecord(current));
  jacket.addEventListener('click', () => selectRecord(current));
  $('.back-song').addEventListener('click', () => selectRecord(current - 1));
  $('.forward-song').addEventListener('click', () => selectRecord(current + 1));
  $('#pick').addEventListener('click', () => selectRecord(current + 1 + Math.floor(Math.random() * (records.length - 1))));
  crickets.addEventListener('click', () => {
    onAir = !!clipOwner || !onAir || !ambientOnly;
    releaseClip();
    ambientOnly = true;
    listen();
  });

  // Decode a single requested landscape. A stale decode cannot replace a
  // newer selection while someone spins the dial quickly.
  let pictureVersion = 0;
  async function show(index) {
    const version = ++pictureVersion;
    if (index === displayed) return;
    const scene = scenes[index];
    const image = new Image();
    image.alt = '';
    image.style.setProperty('--center', scene.center + '%');
    image.src = './media/places/' + scene.id + '.webp';
    try { await image.decode(); } catch {
      if (version === pictureVersion) {
        selected = displayed;
        layout();
        if (stations.contains(document.activeElement)) buttons[selected].focus({preventScroll:true});
      }
      return;
    }
    if (version !== pictureVersion) return;
    displayed = index;
    place.textContent = scene.name;
    field.textContent = scene.sound;
    changeBed();
    const old = landscape.lastElementChild;
    landscape.append(image);
    requestAnimationFrame(() => requestAnimationFrame(() => image.classList.add('show')));
    setTimeout(() => old.remove(), reduced.matches ? 60 : 1300);
  }

  const wrap = number => (number + scenes.length) % scenes.length;
  const buttons = scenes.map((scene, index) => {
    const button = document.createElement('button');
    button.className = 'station';
    button.type = 'button';
    button.setAttribute('role', 'radio');
    const marks = document.createElement('span');
    marks.className = 'graduation';
    marks.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 11; i++) marks.append(document.createElement('i'));
    button.append(marks, scene.name);
    button.addEventListener('click', () => choose(index));
    stations.append(button);
    return button;
  });
  let slide;
  function layout(distance = 0, dragged = 0) {
    slide?.cancel();
    stations.style.transform = '';
    buttons.forEach((button, i) => {
      button.style.order = compact.matches ? wrap(i - selected + 4) : i;
      button.setAttribute('aria-checked', String(i === selected));
      button.tabIndex = i === selected ? 0 : -1;
    });
    if (compact.matches && !reduced.matches && stations.animate && (distance || dragged)) {
      const delta = dragged + distance * buttons[0].getBoundingClientRect().width;
      slide = stations.animate([{transform: 'translateX(' + delta + 'px)'}, {transform:'none'}],
        {duration: 460, easing:'cubic-bezier(.18,.78,.21,1)'});
    }
  }
  function choose(index, dragged = 0) {
    const next = wrap(index);
    const delta = wrap(next - selected + 5) - 5;
    selected = next;
    layout(delta, dragged);
    if (delta) show(next);
  }
  watchMedia(compact, () => layout());
  $('.prev').addEventListener('click', () => choose(selected - 1));
  $('.next').addEventListener('click', () => choose(selected + 1));
  stations.addEventListener('keydown', event => {
    const keys = {ArrowLeft:selected - 1, ArrowRight:selected + 1, ArrowDown:selected + 1,
      ArrowUp:selected - 1, Home:0, End:scenes.length - 1};
    if (!Object.prototype.hasOwnProperty.call(keys, event.key)) return;
    event.preventDefault();
    choose(keys[event.key]);
    buttons[selected].focus({preventScroll:true});
  });

  let drag = null, ignoreClick = false;
  scale.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    drag = {id:event.pointerId, start:event.clientX, dx:0};
  });
  scale.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.start;
    if (Math.abs(dx) < 7 && !ignoreClick) return;
    if (!ignoreClick) {
      scale.setPointerCapture(event.pointerId);
      scale.classList.add('dragging');
      ignoreClick = true;
      slide?.cancel();
    }
    if (compact.matches) {
      const limit = Math.max(0, buttons[0].offsetWidth * 4.5 - scale.clientWidth * .5);
      drag.dx = Math.min(limit, Math.max(-limit, dx));
      stations.style.transform = 'translateX(' + drag.dx + 'px)';
    } else {
      const x = event.clientX - scale.getBoundingClientRect().left;
      drag.over = Math.max(0, Math.min(buttons.length - 1, Math.floor(x / scale.clientWidth * buttons.length)));
      buttons.forEach((button, i) => button.classList.toggle('pointed', drag.over === i));
    }
  });
  function drop(event) {
    if (event.pointerId !== drag?.id) return;
    const {dx, over} = drag;
    drag = null;
    scale.classList.remove('dragging');
    if (ignoreClick) {
      buttons.forEach(button => button.classList.remove('pointed'));
      if (over !== undefined && event.type === 'pointerup') { choose(over); return; }
      const step = event.type !== 'pointerup' || Math.abs(dx) < 18 ? 0 :
        Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / buttons[0].offsetWidth));
      choose(selected - step, dx);
    }
  }
  scale.addEventListener('pointerup', drop);
  scale.addEventListener('pointercancel', drop);
  scale.addEventListener('lostpointercapture', event => {
    // A finger initially belongs to the touched tick. When the dial takes
    // over, that tick also bubbles a capture loss before the next move.
    if (event.target === scale) drop(event);
  });
  scale.addEventListener('pointerleave', event => {
    if (!ignoreClick && event.pointerId === drag?.id) drag = null;
  });
  scale.addEventListener('click', event => {
    if (ignoreClick && event.detail) { event.stopPropagation(); ignoreClick = false; }
  }, true);

  function addCaptions(video, cues) {
    if (!window.VTTCue || !video.addTextTrack) return;
    const track = video.addTextTrack('captions', '中文声音说明', 'zh-CN');
    track.mode = 'disabled';
    cues.forEach(([start, end, text]) => track.addCue(new VTTCue(start, end, text)));
  }

  // At most one foreground recording can replace the shared preview mix.
  function releaseClip() {
    if (!clipOwner) return;
    clipOwner.pause();
    clipOwner = null;
  }
  function claimClip(media) {
    if (clipOwner === media) return;
    releaseClip();
    clipOwner = media;
    stop();
    controls();
  }
  function clipError(media) {
    if (!media.hasAttribute('src')) return;
    if (media === caravan) {
      roll.hidden = false;
      caravan.controls = false;
      angles.forEach(button => button.removeAttribute('aria-current'));
    } else demo.classList.remove('ready');
    media.removeAttribute('src');
    media.load();
    if (media === clipOwner) { releaseClip(); listen(); }
  }
  [caravan, demo].forEach(media => {
    media.addEventListener('error', () => clipError(media));
    media.addEventListener('play', () => { if (!media.paused) claimClip(media); });
    media.addEventListener('ended', () => {
      if (media === clipOwner) { releaseClip(); listen(); }
    });
  });
  function startClip(media) {
    claimClip(media);
    const source = media.src;
    media.play().catch(error => {
      if (error.name !== 'AbortError' && source === media.src) clipError(media);
    });
  }

  // Both renders are stacked inside a single video. The switch only changes
  // the crop. Audio, pause and frame time remain identical across takes.
  // Envelopes are sampled from the corresponding stereo mixes at export.
  const shots = [
    {id:'hearth', bed:'room', start:0, title:'Last Table · Blue Hour Trio', duration:8, fps:25, center:84,
      natural:'现在只看木柴自然燃烧，留意火苗和砖拱上的光。',
      text:'低音渐强，火苗从木柴间升起，暖光铺上地毯。',
      levels:'477765555444443334325866544443333355543322211179cbab8886566666554444443235444444644333332211113332aeeeeddccbaaa99987677687646531'},
    {id:'coast', bed:'island', start:8, title:'Letting Go Of The Past · Holizna', duration:16, fps:24, center:58,
      natural:'现在海浪自然起伏，留意浅滩上的白沫。',
      text:'乐句渐强，浪头在浅滩破碎，白沫顺着岸线铺开。',
      levels:'1111123322223733233966543ac96432b86554cc75433a5654369a878dd96688667665eca97565ca857db7657a887664357856c954456ea7654657669de76311'},
    {id:'rhythm', bed:'dunes', start:24, title:'Saturation · Holizna', duration:8, fps:24, center:85,
      natural:'现在驼队按自己的步速走，留意前脚落地的时刻。',
      text:'跟着鼓点看前脚落地，再看鞍穗怎样荡回来。',
      levels:'8cb9aa9ab8aa889ab899ab9767aa9a88c98a9d9887eed89a8aba968989ca8bb997677b899899888bba888edb88999a9989989ea989b98779a9ba987999bb6541'}
  ];
  let shot = shots[0], counter = 0;
  const stamp = time => '00:' + String(Math.floor(time)).padStart(2, '0');
  function progress() {
    const elapsed = Math.max(0, Math.min(demo.currentTime || 0, shot.duration));
    $('#elapsed rect').setAttribute('width', 512 * elapsed / shot.duration);
    head.value = elapsed;
    const label = stamp(elapsed) + ' / ' + stamp(shot.duration);
    if ($('#piece-time').textContent !== label) $('#piece-time').textContent = label;
  }
  function playback() {
    cancelAnimationFrame(counter);
    const tick = () => {
      progress();
      if (!demo.paused) counter = requestAnimationFrame(tick);
    };
    icon(listenSync, demo.paused ? 'play' : 'pause');
    listenSync.querySelector('span').textContent = !demo.paused ? '暂停' :
      demo.ended ? '再听一遍' : demo.currentTime > 0 ? '继续播放' : '播放实录';
    tick();
  }
  function loadShot() {
    if (!demo.hasAttribute('src')) demo.src = './media/motion/' + shot.id + '.mp4';
  }
  function selectShot(next) {
    const playing = !demo.paused;
    if (demo.hasAttribute('src')) {
      demo.pause();
      demo.removeAttribute('src');
      demo.load();
    }
    shot = shots[next];
    sync.dataset.take = shot.id;
    demo.classList.remove('ready');
    sync.style.setProperty('--framing', shot.center + '%');
    $('#still').src = './media/motion/' + shot.id + '.webp';
    $('#response').textContent = sync.classList.contains('linked') ? shot.text : shot.natural;
    $('#piece-title').textContent = shot.title;
    head.max = shot.duration;
    head.step = 1 / shot.fps;
    $('#wave').setAttribute('d', [...shot.levels].map((level, i) => {
      const h = parseInt(level, 16);
      return 'M' + (i * 4 + 2) + ' ' + (16 - h) + 'v' + (h * 2);
    }).join(''));
    examples.forEach((button, i) => button.setAttribute('aria-pressed', String(i === next)));
    playback();
    if (playing) { loadShot(); startClip(demo); }
    else changeBed();
  }
  examples.forEach((button, i) => button.addEventListener('click', () => {
    if (shots[i] !== shot) selectShot(i);
  }));
  linked.addEventListener('click', () => {
    const following = sync.classList.toggle('linked');
    linked.setAttribute('aria-checked', String(following));
    $('#response').textContent = following ? shot.text : shot.natural;
  });
  listenSync.addEventListener('click', () => {
    if (!demo.paused) { demo.pause(); return; }
    loadShot();
    if (demo.ended) demo.currentTime = 0;
    startClip(demo);
  });
  demo.addEventListener('loadeddata', () => demo.classList.add('ready'));
  demo.addEventListener('play', playback);
  demo.addEventListener('pause', playback);
  demo.addEventListener('seeked', playback);
  head.addEventListener('input', () => {
    loadShot();
    demo.preload = 'auto';
    demo.currentTime = Number(head.value);
    progress();
  });

  // The four chapter marks seek within a single synchronized recording.
  function playClip(seconds) {
    if (!caravan.src) {
      caravan.src = roll.href;
      if (!caravan.textTracks.length) addCaptions(caravan, [
        [0, 5.2, '【风吹过沙脊，《Saturation》响起】'],
        [5.33, 8, '【脚掌一前一后踩进沙里】'],
        [8, 16, '【挂穗晃动，脚步和鼓点交叠】'],
        [16, 26.4, '【镜头拉远，脚步声变轻】']
      ]);
    }
    roll.hidden = true;
    caravan.controls = true;
    caravan.currentTime = seconds;
    startClip(caravan);
  }
  roll.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    playClip(0);
    caravan.focus({preventScroll:true});
  });
  angles.forEach(button => button.addEventListener('click', () => playClip(Number(button.dataset.time))));
  caravan.addEventListener('timeupdate', () => {
    angles.forEach((button, i) => {
      if (caravan.currentTime >= Number(button.dataset.time) &&
          (!angles[i + 1] || caravan.currentTime < Number(angles[i + 1].dataset.time))) {
        button.setAttribute('aria-current', 'true');
      } else button.removeAttribute('aria-current');
    });
  });

  function captions() {
    addCaptions(film, [
      [0, 5.2, '【宇航服内的气流声，Lo-fi 鼓点渐近】'],
      [5.3, 7.9, '【水下的气泡声，音乐变得低沉】'],
      [8, 11, '【海浪拍岸，远处传来海鸥的叫声】'],
      [11.1, 18.3, '【海浪间，Holizna 的《Saturation》继续播放】'],
      [18.6, 25.1, '【风吹过沙丘，驼队的脚步由远及近】'],
      [25.3, 27.9, '【雨落树叶，风铃轻响】'],
      [28, 30.5, '【林间鸟鸣】'],
      [30.7, 33.2, '【木柴噼啪作响】'],
      [33.4, 35.9, '【湖水拍岸】'],
      [36, 38.5, '【冰层下的水流声】'],
      [38.7, 42.6, '【草丛里传来虫鸣】'],
      [42.7, 47.7, '【气流声再度响起，音乐渐远】']
    ]);
  }
  let feature = film, resumeClip = null;
  function openFilm(event) {
    if (!cinema.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const together = event.currentTarget === compare;
    const tall = together && matchMedia('(orientation: portrait)').matches;
    const url = tall ? new URL('./media/compare-tall.mp4', document.baseURI).href : event.currentTarget.href;
    feature = together ? pair : film;
    cinema.classList.toggle('tall', tall);
    $('#pair-alt span').textContent = tall ? '上方为自然运动，下方随音乐律动。' : '左侧为自然运动，右侧随音乐律动。';
    resumeClip = clipOwner && !clipOwner.paused ? clipOwner : null;
    clipOwner?.pause();
    film.hidden = together;
    pair.hidden = !together;
    $('#film-title span').textContent = together ? '音乐律动 · 同屏对照' : '漫游电台';
    $('.film-foot a').href = url;
    cinema.showModal();
    stop();
    controls();
    cover();
    nightMotionState();
    if (feature.src !== url) feature.src = url;
    if (!feature.textTracks.length) {
      if (together) {
        addCaptions(pair, [
          [0, 7.9, '【《Last Table》低音起落，木柴噼啪作响】'],
          [8, 15.9, '【《Letting Go Of The Past》响起，海浪涌上浅滩】'],
          [16, 23.9, '【乐句渐强，浪花沿岸铺开】'],
          [24, 31.8, '【《Saturation》的鼓点和沙地上的脚步声】']
        ]);
      } else captions();
    }
    feature.currentTime = together ? shot.start : 0;
    feature.play().catch(() => { /* Native controls stay available. */ });
  }
  watch.addEventListener('click', openFilm);
  compare.addEventListener('click', openFilm);
  function closeFilm() {
    feature.pause();
    cinema.close();
  }
  $('#exit').addEventListener('click', closeFilm);
  cinema.addEventListener('cancel', () => feature.pause());
  cinema.addEventListener('click', event => {
    if (event.target === cinema) closeFilm();
  });
  cinema.addEventListener('close', () => {
    if (cinema.open) return;
    feature.pause();
    cover();
    nightMotionState();
    listen();
    if (resumeClip && clipOwner === resumeClip && pageVisible) startClip(resumeClip);
    resumeClip = null;
  });

  const pad = n => String(n).padStart(2, '0');
  let clockTimer;
  function clock() {
    clearTimeout(clockTimer);
    if (!pageVisible || !nightVisible || clockFace.classList.contains('invisible')) return;
    const date = new Date();
    const day = $('#local-date'), time = $('#local-time');
    time.textContent = time.dateTime = pad(date.getHours()) + ':' + pad(date.getMinutes());
    day.dateTime = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
    day.textContent = (date.getMonth() + 1) + '月' + date.getDate() + '日　星期' + '日一二三四五六'[date.getDay()];
    clockTimer = setTimeout(clock, 60030 - date.getSeconds() * 1000 - date.getMilliseconds());
  }
  clockSwitch.addEventListener('click', () => {
    const hidden = clockFace.classList.toggle('invisible');
    clockSwitch.setAttribute('aria-pressed', String(!hidden));
    clockSwitch.querySelector('span').textContent = hidden ? '显示时钟' : '隐藏时钟';
    clock();
  });
  function nightMotionState() {
    nightMotion.setAttribute('aria-label', animateNight ? '暂停星空画面' : '播放星空画面');
    icon(nightMotion, animateNight ? 'pause' : 'play');
    if (!animateNight || !nightVisible || !pageVisible || cinema.open) {
      fireflies.pause();
      return;
    }
    if (!fireflies.src) fireflies.src = './media/night.mp4';
    fireflies.muted = true;
    fireflies.play().catch(error => {
      if (error.name === 'AbortError') return;
      animateNight = false;
      nightMotionState();
    });
  }
  fireflies.addEventListener('playing', () => fireflies.classList.add('ready'));
  fireflies.addEventListener('error', () => {
    fireflies.classList.remove('ready');
    nightMotion.hidden = true;
  });
  nightMotion.addEventListener('click', () => { animateNight = !animateNight; nightMotionState(); });

  // Keep chapter and playback state current even when parallax is disabled.
  let activeChapter = -1, scrollFrame;
  function viewport() {
    scrollFrame = 0;
    const bounds = chapters.map(section => section.getBoundingClientRect());
    const height = innerHeight;
    const active = bounds.findIndex(rect => rect.bottom > height * .5);
    if (active !== activeChapter) {
      activeChapter = active;
      anchors.forEach((anchor, i) => {
        if (i === active) anchor.setAttribute('aria-current', 'location');
        else anchor.removeAttribute('aria-current');
      });
      inOrbit = active === 0;
      inNight = chapters[active]?.id === 'night';
      changeBed();
    }
    if (clipOwner && !document.fullscreenElement && !clipOwner.webkitDisplayingFullscreen) {
      const frame = (clipOwner === demo ? sync : caravan).getBoundingClientRect();
      if (frame.bottom <= 0 || frame.top >= height) { releaseClip(); listen(); }
    }
    const boundary = bounds[1].top;
    const visible = boundary > 0;
    if (coverVisible !== visible) { coverVisible = visible; cover(); }
    const nightShown = bounds[bounds.length - 1].top < height;
    if (nightVisible !== nightShown) { nightVisible = nightShown; clock(); nightMotionState(); }
    if (reduced.matches || !desktopScroll.matches) return;
    bounds.forEach((rect, i) => {
      if (rect.bottom < 0 || rect.top > height) return;
      const offset = Math.max(-1, Math.min(1, -rect.top / height));
      if (chapters[i].id === 'sync') {
        sync.style.setProperty('--pair-offset', (offset * height * .03).toFixed(2) + 'px');
      } else if (chapters[i].id === 'records' || chapters[i].id === 'pulse') {
        chapters[i].style.setProperty('--float', (offset * Math.min(44, height * .047)).toFixed(2) + 'px');
      } else {
        const amount = i === 0 ? .115 : .046;
        chapters[i].style.setProperty('--depth', (offset * height * amount).toFixed(2) + 'px');
      }
    });
  }
  function scroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(viewport);
  }
  function visibility(visible) {
    if (pageVisible === visible) return;
    pageVisible = visible;
    if (!visible) { feature.pause(); clipOwner?.pause(); }
    cover();
    clock();
    nightMotionState();
    listen();
  }
  window.addEventListener('scroll', scroll, {passive:true});
  window.addEventListener('resize', scroll);
  window.addEventListener('pagehide', () => visibility(false));
  window.addEventListener('pageshow', () => visibility(!document.hidden));
  document.addEventListener('visibilitychange', () => visibility(!document.hidden));
  $('.tuner').hidden = speaker.hidden = motion.hidden = false;
  for (const selector of ['.examples', '.trial', '.deck', '.playlist', '.angles', '.night-tools', '.chapters', '#clock-face', '#crickets']) {
    $(selector).hidden = false;
  }
  selectShot(0);
  controls();
  layout();
  viewport();
  cover();
})();
