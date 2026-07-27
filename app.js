/* ==========================================================================
   歌い手9タイプ診断 - アプリロジック
   ========================================================================== */
(function(){
  "use strict";

  const WORLD_ORDER = ["moon", "earth", "sun"];
  const VALUE_ORDER = ["sakuhin", "kojin", "tsunagari"];
  const POINTS = [4, 2, 1]; // 1位, 2位, 3位

  /* ---------------------------------------------------------------------
     DOM refs
  --------------------------------------------------------------------- */
  const screenIntro = document.getElementById("screen-intro");
  const screenQuestion = document.getElementById("screen-question");
  const screenLoading = document.getElementById("screen-loading");
  const screenResult = document.getElementById("screen-result");

  const startBtn = document.getElementById("startBtn");
  const introCompassEl = document.getElementById("introCompass");

  const progressFill = document.getElementById("progressFill");
  const qCountEl = document.getElementById("qCount");
  const qTagText = document.getElementById("qTagText");
  const qTagDot = document.querySelector("#qTag .dot");
  const qTextEl = document.getElementById("qText");
  const qOptionsEl = document.getElementById("qOptions");
  const rankInstructionEl = document.getElementById("rankInstruction");
  const backBtn = document.getElementById("backBtn");
  const nextBtn = document.getElementById("nextBtn");
  const loadingText = document.getElementById("loadingText");

  /* ---------------------------------------------------------------------
     State
  --------------------------------------------------------------------- */
  const state = {
    current: 0,
    answers: new Array(QUESTIONS.length).fill(null), // each: [axisValue,axisValue,axisValue] in rank order
    tempOrder: [],
    questionSet: null // QUESTIONS with each question's options shuffled, generated fresh per attempt
  };

  function shuffleArray(arr){
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function buildShuffledQuestionSet(){
    return QUESTIONS.map(q => Object.assign({}, q, { options: shuffleArray(q.options) }));
  }

  const LOADING_MESSAGES = [
    "回答から、あなたの傾向を読み取っています…",
    "深める・育てる・広げる、どこに近いか計算中…",
    "作品・個人・つながり、どこに重みがあるか確認中…",
    "あなたにぴったりのタイプを選び出しています…"
  ];

  /* ---------------------------------------------------------------------
     Screen switching
  --------------------------------------------------------------------- */
  function showScreen(el){
    [screenIntro, screenQuestion, screenLoading, screenResult].forEach(s => {
      s.classList.remove("active");
    });
    el.classList.add("active");
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  /* ---------------------------------------------------------------------
     SVG helpers
  --------------------------------------------------------------------- */
  function polar(cx, cy, r, angleDeg){
    const rad = (angleDeg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function donutSegmentPath(cx, cy, rOuter, rInner, startAngle, endAngle){
    const p1 = polar(cx, cy, rOuter, startAngle);
    const p2 = polar(cx, cy, rOuter, endAngle);
    const p3 = polar(cx, cy, rInner, endAngle);
    const p4 = polar(cx, cy, rInner, startAngle);
    const largeArc = (endAngle - startAngle) > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} `
      + `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} `
      + `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} `
      + `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
  }

  /** Builds the 9-position diagnostic wheel using real character portraits. */
  function buildWheel(opts){
    opts = opts || {};
    const size = opts.size || 240;
    const cx = size / 2, cy = size / 2;
    const trackR = size * 0.36;
    const avatarR = size * 0.105;
    const segAngle = 360 / 9;
    let idx = 0;
    let items = [];

    WORLD_ORDER.forEach(w => {
      VALUE_ORDER.forEach(v => {
        const key = `${w}-${v}`;
        const type = TYPES[key];
        const world = WORLD_AXIS[w];
        const angle = idx * segAngle;
        const pos = polar(cx, cy, trackR, angle);
        const hasHighlight = !!opts.highlightKey;
        const isHi = opts.highlightKey === key;
        const opacity = hasHighlight ? (isHi ? 1 : 0.22) : 1;
        const grayscale = hasHighlight && !isHi ? "grayscale(0.6)" : "none";
        const rScale = hasHighlight && isHi ? avatarR * 1.28 : avatarR;
        const strokeW = hasHighlight && isHi ? size * 0.016 : size * 0.007;
        const uid = key + "-" + idx + "-" + Math.random().toString(36).slice(2, 6);

        items.push(
          `<g opacity="${opacity}" style="filter:${grayscale};">`
          + `<defs><clipPath id="wclip-${uid}"><circle cx="${pos.x.toFixed(2)}" cy="${pos.y.toFixed(2)}" r="${rScale.toFixed(2)}"></circle></clipPath></defs>`
          + `<image href="${encodeURI(type.image)}" x="${(pos.x - rScale).toFixed(2)}" y="${(pos.y - rScale).toFixed(2)}" width="${(rScale * 2).toFixed(2)}" height="${(rScale * 2).toFixed(2)}" clip-path="url(#wclip-${uid})" preserveAspectRatio="xMidYMid slice"></image>`
          + `<circle cx="${pos.x.toFixed(2)}" cy="${pos.y.toFixed(2)}" r="${rScale.toFixed(2)}" fill="none" stroke="${world.hex}" stroke-width="${strokeW.toFixed(2)}"></circle>`
          + `</g>`
        );
        idx++;
      });
    });

    return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="9タイプ診断ホイール">`
      + `<circle cx="${cx}" cy="${cy}" r="${trackR}" fill="none" stroke="rgba(243,234,217,0.14)" stroke-width="1"></circle>`
      + `<g>${items.join("")}</g>`
      + `</svg>`;
  }

  /** Builds a per-type emblem: real character portrait in a colored ring, world/value badge in the corner. */
  function buildEmblem(typeKey, size){
    size = size || 168;
    const type = TYPES[typeKey];
    const world = WORLD_AXIS[type.world];
    const value = VALUE_AXIS[type.value];
    const cx = size / 2, cy = size / 2;
    const r = size * 0.46;
    const uid = typeKey + "-" + Math.random().toString(36).slice(2, 7);
    const showBadge = size >= 90;
    const badgePos = polar(cx, cy, r * 0.98, 135);

    const badge = showBadge
      ? `<g transform="translate(${badgePos.x.toFixed(2)},${badgePos.y.toFixed(2)})">`
        + `<circle r="${size * 0.115}" fill="#241B14" stroke="${world.hex}" stroke-width="1.5"></circle>`
        + `<text x="0" y="${size * 0.04}" text-anchor="middle" font-size="${size * 0.13}">${value.emoji}</text>`
        + `</g>`
      : "";

    return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${type.name}のアイコン">`
      + `<defs>`
      + `<clipPath id="clip-${uid}"><circle cx="${cx}" cy="${cy}" r="${r}"></circle></clipPath>`
      + `<radialGradient id="glow-${uid}" cx="50%" cy="45%" r="65%">`
      + `<stop offset="60%" stop-color="${world.hex}" stop-opacity="0"></stop>`
      + `<stop offset="100%" stop-color="${world.hex}" stop-opacity="0.5"></stop>`
      + `</radialGradient>`
      + `</defs>`
      + `<circle cx="${cx}" cy="${cy}" r="${size * 0.49}" fill="url(#glow-${uid})"></circle>`
      + `<image href="${encodeURI(type.image)}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#clip-${uid})" preserveAspectRatio="xMidYMid slice"></image>`
      + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${world.hex}" stroke-width="${size * 0.028}"></circle>`
      + badge
      + `</svg>`;
  }

  function findKeyByName(name){
    return Object.keys(TYPES).find(k => TYPES[k].name === name);
  }


  /* ---------------------------------------------------------------------
     Intro
  --------------------------------------------------------------------- */
  function renderIntroCompass(){
    introCompassEl.innerHTML = buildWheel({ size: 240 });
  }

  startBtn.addEventListener("click", () => {
    state.questionSet = buildShuffledQuestionSet();
    state.answers = new Array(QUESTIONS.length).fill(null);
    state.current = 0;
    renderQuestion(0);
    showScreen(screenQuestion);
  });

  /* ---------------------------------------------------------------------
     Question rendering
  --------------------------------------------------------------------- */
  function renderQuestion(index){
    const q = state.questionSet[index];
    state.current = index;
    state.tempOrder = state.answers[index] ? state.answers[index].slice() : [];

    // header
    progressFill.style.width = ((index) / QUESTIONS.length * 100) + "%";
    qCountEl.textContent = `${index + 1} / ${QUESTIONS.length}`;

    const isValueQ = q.axis === "value";
    qTagText.textContent = q.tag;
    qTagDot.style.background = isValueQ ? "var(--sun)" : "var(--moon)";

    qTextEl.textContent = q.text;

    // options
    qOptionsEl.innerHTML = "";
    q.options.forEach(opt => {
      const btn = document.createElement("button");
      btn.className = "option";
      btn.type = "button";
      btn.dataset.key = opt.key;
      btn.dataset.axisValue = opt.axisValue;
      btn.innerHTML = `
        <span class="rank-badge">${opt.key}</span>
        <span class="opt-text">
          <span class="opt-letter">${opt.key}</span>
          ${opt.text}
        </span>
      `;
      btn.addEventListener("click", () => onOptionTap(opt.axisValue, btn));
      qOptionsEl.appendChild(btn);
    });

    syncOptionUI();
    updateNextState();
  }

  function onOptionTap(axisValue, btnEl){
    const pos = state.tempOrder.indexOf(axisValue);
    if (pos > -1){
      // already ranked -> un-rank it
      state.tempOrder.splice(pos, 1);
    } else if (state.tempOrder.length < 3){
      state.tempOrder.push(axisValue);
    }
    syncOptionUI();
    updateNextState();
  }

  function syncOptionUI(){
    const buttons = qOptionsEl.querySelectorAll(".option");
    buttons.forEach(btn => {
      const av = btn.dataset.axisValue;
      const rank = state.tempOrder.indexOf(av);
      const badge = btn.querySelector(".rank-badge");
      if (rank > -1){
        btn.classList.add("ranked");
        badge.textContent = (rank + 1) + "位";
      } else {
        btn.classList.remove("ranked");
        badge.textContent = btn.dataset.key;
      }
    });

    const remaining = 3 - state.tempOrder.length;
    if (remaining === 3){
      rankInstructionEl.textContent = "一番近いと感じるものから順にタップしてください";
    } else if (remaining === 2){
      rankInstructionEl.textContent = "続けて、2番目に近いものをタップしてください";
    } else if (remaining === 1){
      rankInstructionEl.textContent = "最後に、3番目のものをタップしてください";
    } else {
      rankInstructionEl.textContent = "並べ終わりました。「次へ」に進みましょう";
    }
  }

  function updateNextState(){
    if (state.tempOrder.length === 3){
      nextBtn.classList.add("enabled");
    } else {
      nextBtn.classList.remove("enabled");
    }
    if (state.current === 0){
      backBtn.classList.add("hidden");
    } else {
      backBtn.classList.remove("hidden");
    }
  }

  backBtn.addEventListener("click", () => {
    if (state.current === 0){
      showScreen(screenIntro);
      return;
    }
    renderQuestion(state.current - 1);
  });

  nextBtn.addEventListener("click", () => {
    if (state.tempOrder.length !== 3) return;
    state.answers[state.current] = state.tempOrder.slice();

    if (state.current < QUESTIONS.length - 1){
      renderQuestion(state.current + 1);
    } else {
      progressFill.style.width = "100%";
      runLoadingThenResult();
    }
  });

  /* ---------------------------------------------------------------------
     Scoring
  --------------------------------------------------------------------- */
  function computeTypeKey(){
    const valueScores = { sakuhin: 0, kojin: 0, tsunagari: 0 };
    const worldScores = { moon: 0, earth: 0, sun: 0 };
    const valueFirstCount = { sakuhin: 0, kojin: 0, tsunagari: 0 };
    const worldFirstCount = { moon: 0, earth: 0, sun: 0 };

    QUESTIONS.forEach((q, i) => {
      const order = state.answers[i];
      if (!order) return;
      order.forEach((axisValue, rankIdx) => {
        const pts = POINTS[rankIdx];
        if (q.axis === "value"){
          valueScores[axisValue] += pts;
          if (rankIdx === 0) valueFirstCount[axisValue]++;
        } else {
          worldScores[axisValue] += pts;
          if (rankIdx === 0) worldFirstCount[axisValue]++;
        }
      });
    });

    function pickTop(scores, firstCount, priorityOrder){
      let best = priorityOrder[0];
      priorityOrder.forEach(key => {
        if (scores[key] > scores[best]) best = key;
        else if (scores[key] === scores[best] && firstCount[key] > firstCount[best]) best = key;
      });
      return best;
    }

    const topValue = pickTop(valueScores, valueFirstCount, VALUE_ORDER);
    const topWorld = pickTop(worldScores, worldFirstCount, WORLD_ORDER);

    return `${topWorld}-${topValue}`;
  }

  /* ---------------------------------------------------------------------
     Loading -> Result
  --------------------------------------------------------------------- */
  function runLoadingThenResult(){
    showScreen(screenLoading);
    let i = 0;
    loadingText.textContent = LOADING_MESSAGES[0];
    const interval = setInterval(() => {
      i++;
      if (i < LOADING_MESSAGES.length){
        loadingText.textContent = LOADING_MESSAGES[i];
      }
    }, 550);

    setTimeout(() => {
      clearInterval(interval);
      const typeKey = computeTypeKey();
      renderResult(typeKey, { sharedPreview: false });
      showScreen(screenResult);
      updateUrlForType(typeKey);
    }, 2200);
  }

  function updateUrlForType(typeKey){
    if (!window.history || !window.history.replaceState) return;
    const url = new URL(window.location.href);
    url.searchParams.set("type", typeKey);
    window.history.replaceState({}, "", url.toString());
  }

  /* ---------------------------------------------------------------------
     Result rendering
  --------------------------------------------------------------------- */
  function paragraphs(arr){
    return arr.map(t => `<p>${t}</p>`).join("");
  }
  function bullets(arr){
    return `<ul class="bullet-list">${arr.map(t => `<li>${t}</li>`).join("")}</ul>`;
  }

  function buildShareUrl(typeKey){
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set("type", typeKey);
    return url.toString();
  }

  function renderResult(typeKey, opts){
    opts = opts || {};
    const type = TYPES[typeKey];
    const world = WORLD_AXIS[type.world];
    const value = VALUE_AXIS[type.value];
    const shareUrl = buildShareUrl(typeKey);
    const shareText = `私のタイプは「${type.name}」でした🎤\n「${type.belief}」\n\n#歌い手9タイプ診断 であなたのタイプも診断してみて`;
    const xIntent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;

    const growthKey = findKeyByName(type.growthPartner.name);
    const synergyKey = findKeyByName(type.synergyPartner.name);

    const sharedBanner = opts.sharedPreview
      ? `<div class="shared-banner">✦ これは「${type.name}」タイプの診断結果です。あなた自身のタイプも診断してみましょう。</div>`
      : "";

    screenResult.innerHTML = `
      ${sharedBanner}
      <div class="result-hero">
        <div class="emblem-wrap">
          <div class="emblem-halo" style="background:${world.hex}"></div>
          ${buildEmblem(typeKey, 168)}
        </div>
        <div class="type-axis-labels">
          <span>${world.emoji} ${world.sub}</span>
          <span>${value.emoji} ${value.short}</span>
        </div>
        <h1 class="type-name">${type.name}</h1>
        <p class="type-tagline">${type.belief}</p>
      </div>

      <div class="fan-summary-card">
        <p class="fan-summary-title">あなたの「ファンの増やし方」</p>
        <div class="summary-row">
          <p class="summary-row-label">🎯 惹かれやすいファン</p>
          <p class="summary-row-body">${type.fansIntro}</p>
        </div>
        <div class="summary-row">
          <p class="summary-row-label">📣 相性の良い発信方法</p>
          <div class="summary-chip-row">
            ${type.channels.map(c => `<span class="summary-chip">${c.title}</span>`).join("")}
          </div>
        </div>
        <div class="summary-row">
          <p class="summary-row-label">▶️ まずやってみる一歩</p>
          <p class="summary-row-body first-step">${type.firstStep}</p>
        </div>
      </div>

      <p class="section-divider">なぜこの方法があなたに合うのか、<br>ここから詳しくお伝えします。</p>

      <div class="section-block">
        <p class="section-title">あなたはこんな歌い手です</p>
        <div class="section-body">
          <p>${type.lead}</p>
          ${paragraphs(type.aboutYou)}
        </div>
      </div>

      <div class="section-block">
        <p class="section-title">あなたの強み</p>
        <div class="strength-grid">
          ${type.strengths.map((s, i) => `
            <div class="strength-item">
              <div>
                <span class="strength-num">0${i + 1}</span>
                <h4>${s.title}</h4>
                <p>${s.desc}</p>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="section-block">
        <p class="section-title">活動で大切にしたいこと</p>
        <div class="section-body">
          <p>${type.activityIntro}</p>
        </div>
        ${bullets(type.activityBullets)}
      </div>

      <div class="section-block">
        <p class="section-title">あなたに惹かれやすいファン</p>
        <div class="section-body">
          <p>${type.fansIntro}</p>
        </div>
        ${bullets(type.fansBullets)}
        <div class="section-body" style="margin-top:14px;">
          <p>${type.fansNote}</p>
        </div>
      </div>

      <div class="section-block">
        <p class="section-title">相性の良い発信方法</p>
        ${type.channels.map(c => `
          <div class="channel-card">
            <h4>${c.title}</h4>
            ${bullets(c.points)}
          </div>
        `).join("")}
      </div>

      <div class="section-block">
        <p class="section-title">おすすめのファンとの関わり方</p>
        <div class="section-body">
          <p>${type.relationIntro}</p>
        </div>
        ${bullets(type.relationBullets)}
      </div>

      <div class="section-block">
        <p class="section-title">意識しておくとよいこと</p>
        <div class="callout">
          <p>${type.caution}</p>
        </div>
      </div>

      <div class="section-block">
        <div class="first-step-card">
          <p class="section-title">まずやってみる一歩</p>
          <p>${type.firstStep}</p>
        </div>
      </div>

      <div class="section-block">
        <p class="section-title">あなたの可能性を広げてくれるタイプ</p>
        <div class="mini-wheel-wrap">${buildWheel({ size: 200, highlightKey: typeKey })}</div>
        <div class="partner-grid">
          <div class="partner-card">
            <div class="p-emblem">${growthKey ? buildEmblem(growthKey, 46) : ""}</div>
            <div>
              <h4>次の可能性を広げてくれるタイプ</h4>
              <p class="p-name">${type.growthPartner.name}</p>
              <p class="p-desc">${type.growthPartner.desc}</p>
            </div>
          </div>
          <div class="partner-card">
            <div class="p-emblem">${synergyKey ? buildEmblem(synergyKey, 46) : ""}</div>
            <div>
              <h4>一緒に新しい価値を作れるタイプ</h4>
              <p class="p-name">${type.synergyPartner.name}</p>
              <p class="p-desc">${type.synergyPartner.desc}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="message-block">
        <p class="section-title" style="justify-content:center;">あなたへの応援メッセージ</p>
        <p>${type.message}</p>
      </div>

      <div class="share-block">
        <p class="share-title">診断結果をシェアする</p>
        <p class="share-sub">友達や仲間の歌い手さんにもすすめてみましょう</p>
        <div class="share-buttons">
          <button class="share-btn native" id="nativeShareBtn" style="display:none;">📤 シェアする</button>
          <a class="share-btn x" href="${xIntent}" target="_blank" rel="noopener noreferrer">𝕏 でシェアする</a>
          <button class="share-btn copy" id="copyLinkBtn">🔗 結果ページのリンクをコピー</button>
        </div>
      </div>

      <div class="restart-row">
        <button class="btn-ghost" id="restartBtn">${opts.sharedPreview ? "自分も診断してみる" : "もう一度診断する"}</button>
      </div>

      <footer class="site-footer">歌い手9タイプ診断 &mdash; 深める・育てる・広げる × 作品・個人・つながり</footer>
    `;

    // wire up share / restart buttons
    const nativeBtn = document.getElementById("nativeShareBtn");
    if (navigator.share){
      nativeBtn.style.display = "flex";
      nativeBtn.addEventListener("click", () => {
        navigator.share({ title: `歌い手9タイプ診断: ${type.name}`, text: shareText, url: shareUrl }).catch(() => {});
      });
    }

    const copyBtn = document.getElementById("copyLinkBtn");
    copyBtn.addEventListener("click", () => {
      copyToClipboard(shareUrl).then(() => {
        copyBtn.classList.add("copied");
        copyBtn.textContent = "✓ コピーしました";
        setTimeout(() => {
          copyBtn.classList.remove("copied");
          copyBtn.textContent = "🔗 結果ページのリンクをコピー";
        }, 2000);
      });
    });

    document.getElementById("restartBtn").addEventListener("click", () => {
      if (opts.sharedPreview){
        // go to intro fresh, strip type param
        const url = new URL(window.location.origin + window.location.pathname);
        window.history.replaceState({}, "", url.toString());
        showScreen(screenIntro);
      } else {
        state.answers = new Array(QUESTIONS.length).fill(null);
        const url = new URL(window.location.origin + window.location.pathname);
        window.history.replaceState({}, "", url.toString());
        showScreen(screenIntro);
      }
    });
  }

  function copyToClipboard(text){
    if (navigator.clipboard && navigator.clipboard.writeText){
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text){
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* noop */ }
    document.body.removeChild(ta);
  }

  /* ---------------------------------------------------------------------
     Boot
  --------------------------------------------------------------------- */
  function boot(){
    renderIntroCompass();

    const params = new URLSearchParams(window.location.search);
    const sharedType = params.get("type");

    if (sharedType && TYPES[sharedType]){
      renderResult(sharedType, { sharedPreview: true });
      showScreen(screenResult);
    } else {
      showScreen(screenIntro);
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
